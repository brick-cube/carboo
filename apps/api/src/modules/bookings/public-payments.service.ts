import Stripe from "stripe";
import { BookingStatus, PaymentStatus, Prisma, SeatLockStatus, TripSeatSegmentStatus } from "../../generated/prisma/client.js";
import { prisma } from "../../config/database.js";
import { env } from "../../config/env.js";
import { AppError } from "../../common/errors/app-error.js";
import { trySendBookingConfirmationEmail } from "./booking-emails.service.js";
import { trySendBookingConfirmationSms } from "./booking-sms.service.js";

function stripeClient() {
  if (!env.STRIPE_SECRET_KEY) throw new AppError("PAYMENTS_UNAVAILABLE", "Online payment is not configured on this server", 503);
  return new Stripe(env.STRIPE_SECRET_KEY);
}

export async function createStripeCheckout(bookingId: string) {
  const booking = await prisma.booking.findUnique({ where: { id: bookingId }, include: { seats: true, seatLock: true, baggageItems: true } });
  if (!booking || booking.status !== BookingStatus.PENDING_PAYMENT || !booking.seatLock || booking.seatLock.status !== SeatLockStatus.ACTIVE || booking.expiresAt! <= new Date()) {
    throw new AppError("BOOKING_EXPIRED", "The seat hold has expired. Please choose seats again.", 409);
  }
  if (!booking.seats.length) throw new AppError("BOOKING_EMPTY", "This booking has no seats", 400);
  if (!env.STRIPE_WEBHOOK_SECRET) throw new AppError("PAYMENTS_UNAVAILABLE", "Stripe webhook is not configured on this server", 503);
  const existingPayment = await prisma.payment.findFirst({ where: { bookingId, status: PaymentStatus.CHECKOUT_PENDING, checkoutUrl: { not: null } }, orderBy: { createdAt: "desc" } });
  if (existingPayment?.checkoutUrl) return { checkoutUrl: existingPayment.checkoutUrl };
  const stripe = stripeClient();
  const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = booking.seats.map(seat => ({ quantity: 1, price_data: { currency: booking.currency.toLowerCase(), unit_amount: Math.round(Number(seat.lineTotal) * 100), product_data: { name: `M Fly seat ${seat.seatNumber}` } } }));
  for (const item of booking.baggageItems) {
    lineItems.push({ quantity: item.quantity, price_data: { currency: item.currency.toLowerCase(), unit_amount: Math.round(Number(item.pricePerItem) * 100), product_data: { name: `Additional baggage · ${Number(item.weightKg)} kg` } } });
  }
  // Keep a pending pre-upgrade hold payable if it still uses the old one-option fields.
  if (!booking.baggageItems.length && Number(booking.baggagePricePerPassenger) > 0 && Number(booking.baggageTotal) > 0) {
    lineItems.push({ quantity: booking.seats.length, price_data: { currency: booking.currency.toLowerCase(), unit_amount: Math.round(Number(booking.baggagePricePerPassenger) * 100), product_data: { name: `Baggage allowance up to ${Number(booking.baggageWeightKg)} kg per passenger` } } });
  }
  const session = await stripe.checkout.sessions.create({
    mode: "payment", customer_email: booking.customerEmail,
    client_reference_id: booking.id,
    metadata: { bookingId: booking.id },
    success_url: `${env.WEB_BASE_URL}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${env.WEB_BASE_URL}/trips?checkout=cancelled`,
    // Stripe Checkout requires a 30-minute minimum. The booking hold itself remains 5 minutes;
    // the webhook rejects late payment and refunds it if Stripe completes after that hold.
    expires_at: Math.floor(Date.now() / 1000) + 30 * 60,
    line_items: lineItems,
  }, { idempotencyKey: `carboo-booking-${booking.id}` });
  await prisma.payment.create({ data: { bookingId: booking.id, status: PaymentStatus.CHECKOUT_PENDING, amount: booking.totalAmount, currency: booking.currency, stripeCheckoutSessionId: session.id, checkoutUrl: session.url } });
  if (!session.url) throw new AppError("PAYMENT_SESSION_FAILED", "Stripe did not return a checkout link", 502);
  return { checkoutUrl: session.url };
}

export async function getCheckoutStatus(sessionId: string) {
  const stripe = stripeClient();
  const session = await stripe.checkout.sessions.retrieve(sessionId);
  const payment = await prisma.payment.findUnique({ where: { stripeCheckoutSessionId: sessionId }, include: { booking: true } });
  if (!payment) throw new AppError("PAYMENT_NOT_FOUND", "Payment session not found", 404);
  return { paymentStatus: session.payment_status, paymentRecordStatus: payment.status, bookingStatus: payment.booking.status, bookingCode: payment.booking.bookingCode, amount: payment.booking.totalAmount, currency: payment.booking.currency };
}

export async function handleStripeWebhook(rawBody: Buffer, signature: string | undefined) {
  if (!env.STRIPE_SECRET_KEY || !env.STRIPE_WEBHOOK_SECRET) throw new AppError("PAYMENTS_UNAVAILABLE", "Stripe webhook is not configured", 503);
  if (!signature) throw new AppError("INVALID_WEBHOOK", "Missing Stripe signature", 400);
  const stripe = stripeClient();
  const event = stripe.webhooks.constructEvent(rawBody, signature, env.STRIPE_WEBHOOK_SECRET);
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const session = event.data.object;
    if (session.payment_status !== "paid") return;
    const payment = await prisma.payment.findUnique({ where: { stripeCheckoutSessionId: session.id }, include: { booking: { include: { seatLock: true, seats: true } } } });
    if (!payment || payment.status === PaymentStatus.SUCCEEDED) return;
    const booking = payment.booking;
    const holdValid = booking.status === BookingStatus.PENDING_PAYMENT && booking.expiresAt && booking.expiresAt > new Date() && booking.seatLock?.status === SeatLockStatus.ACTIVE && booking.seatLock.expiresAt > new Date();
    if (!holdValid) {
      if (payment.status === PaymentStatus.REFUND_PENDING) return;
      if (session.payment_intent && typeof session.payment_intent === "string") await stripe.refunds.create({ payment_intent: session.payment_intent, reason: "requested_by_customer", metadata: { bookingId: booking.id, automatic: "expired-seat-hold" } }, { idempotencyKey: `expired-hold-refund-${payment.id}` });
      await prisma.payment.update({ where: { id: payment.id }, data: { status: PaymentStatus.REFUND_PENDING, stripePaymentIntentId: typeof session.payment_intent === "string" ? session.payment_intent : null, failureMessage: "Paid after the 5-minute seat hold expired; refund initiated." } });
      return;
    }
    await prisma.$transaction(async tx => {
      await tx.payment.update({ where: { id: payment.id }, data: { status: PaymentStatus.SUCCEEDED, stripePaymentIntentId: typeof session.payment_intent === "string" ? session.payment_intent : null, paidAt: new Date() } });
      await tx.booking.update({ where: { id: booking.id }, data: { status: BookingStatus.CONFIRMED, confirmedAt: new Date(), expiresAt: null } });
      await tx.seatLock.update({ where: { id: booking.seatLock!.id }, data: { status: SeatLockStatus.CONVERTED } });
      for (const bookingSeat of booking.seats) {
        await tx.tripSeatSegment.updateMany({ where: { tripId: booking.tripId, vehicleSeatId: bookingSeat.vehicleSeatId, segmentIndex: { gte: booking.fromStopIndex, lt: booking.toStopIndex }, lockId: booking.seatLock!.id, status: TripSeatSegmentStatus.LOCKED }, data: { status: TripSeatSegmentStatus.BOOKED, bookingSeatId: bookingSeat.id } });
      }
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    await trySendBookingConfirmationEmail(booking.id);
    await trySendBookingConfirmationSms(booking.id);
    return;
  }
  if (event.type === "checkout.session.expired" || event.type === "checkout.session.async_payment_failed") {
    const session = event.data.object;
    const payment = await prisma.payment.findUnique({ where: { stripeCheckoutSessionId: session.id }, include: { booking: { include: { seatLock: true } } } });
    if (!payment || payment.booking.status !== BookingStatus.PENDING_PAYMENT) return;
    await prisma.$transaction(async tx => {
      await tx.payment.update({ where: { id: payment.id }, data: { status: PaymentStatus.FAILED } });
      await tx.booking.update({ where: { id: payment.bookingId }, data: { status: BookingStatus.EXPIRED, expiresAt: new Date() } });
      if (payment.booking.seatLock) {
        await tx.tripSeatSegment.updateMany({ where: { lockId: payment.booking.seatLock.id, status: TripSeatSegmentStatus.LOCKED }, data: { status: TripSeatSegmentStatus.AVAILABLE, lockId: null } });
        await tx.seatLock.update({ where: { id: payment.booking.seatLock.id }, data: { status: SeatLockStatus.EXPIRED, releasedAt: new Date() } });
      }
    });
  }
  if (event.type === "charge.refunded") {
    const charge = event.data.object;
    const intentId = typeof charge.payment_intent === "string" ? charge.payment_intent : null;
    if (!intentId) return;
    const payment = await prisma.payment.findFirst({ where: { stripePaymentIntentId: intentId } });
    if (!payment) return;
    await prisma.$transaction([
      prisma.payment.update({ where: { id: payment.id }, data: { status: PaymentStatus.REFUNDED } }),
      prisma.booking.update({ where: { id: payment.bookingId }, data: { status: BookingStatus.REFUNDED } }),
    ]);
  }
}
