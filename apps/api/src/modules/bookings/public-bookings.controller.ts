import type { Request, Response } from "express";
import { z } from "zod";
import { asyncHandler } from "../../common/utils/async-handler.js";
import { createGuestSeatHold, materializePublicTrip } from "./public-bookings.service.js";
import { createStripeCheckout, getCheckoutStatus, handleStripeWebhook } from "./public-payments.service.js";
import { getPublicBookingManage, requestGuestBookingCancellation } from "./public-booking-manage.service.js";
import { normalizePhoneNumber } from "../../common/utils/phone.js";

const phoneSchema = z.string().trim().min(7).max(25)
  .transform((value) => normalizePhoneNumber(value) ?? value)
  .pipe(z.string().regex(/^\+[1-9]\d{7,14}$/, "Enter a valid phone number with country code, such as +1 416 555 0123."));

const materializeSchema = z.object({ templateId: z.string().uuid(), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) });
const holdSchema = z.object({
  tripId: z.string().uuid(), seatIds: z.array(z.string().uuid()).min(1).max(8),
  baggageItems: z.array(z.object({ baggageOptionId: z.string().uuid(), quantity: z.number().int().min(1).max(50) })).max(20).optional(),
  fromStopIndex: z.number().int().min(0), toStopIndex: z.number().int().min(1),
  customerName: z.string().trim().min(2).max(100), customerEmail: z.string().trim().email().max(255), customerPhone: phoneSchema,
  boardingLocation: z.string().trim().min(2).max(250).optional(), droppingLocation: z.string().trim().min(2).max(250).optional(),
});
const guestCancellationSchema = z.object({
  email: z.string().trim().email().max(255),
  reason: z.string().trim().max(1000).optional(),
});

export const materializeTripController = asyncHandler(async (req: Request, res: Response) => {
  const input = materializeSchema.parse(req.body);
  res.status(201).json({ success: true, data: await materializePublicTrip(input.templateId, input.date) });
});

export const createSeatHoldController = asyncHandler(async (req: Request, res: Response) => {
  const input = holdSchema.parse(req.body);
  const userId = req.auth?.user.id;
  res.status(201).json({ success: true, data: await createGuestSeatHold({ tripId: input.tripId, seatIds: input.seatIds, fromStopIndex: input.fromStopIndex, toStopIndex: input.toStopIndex, customerName: input.customerName, customerEmail: input.customerEmail, customerPhone: input.customerPhone, ...(input.baggageItems !== undefined ? { baggageItems: input.baggageItems } : {}), ...(input.boardingLocation !== undefined ? { boardingLocation: input.boardingLocation } : {}), ...(input.droppingLocation !== undefined ? { droppingLocation: input.droppingLocation } : {}), ...(userId !== undefined ? { userId } : {}) }) });
});

export const createCheckoutController = asyncHandler(async (req: Request, res: Response) => {
  const bookingId = z.string().uuid().parse(req.params.bookingId);
  res.json({ success: true, data: await createStripeCheckout(bookingId) });
});

export const checkoutStatusController = asyncHandler(async (req: Request, res: Response) => {
  const sessionId = z.string().min(1).max(255).parse(req.query.session_id);
  res.json({ success: true, data: await getCheckoutStatus(sessionId) });
});

export const publicBookingManageController = asyncHandler(async (req: Request, res: Response) => {
  const bookingCode = z.string().regex(/^CB-[A-Z0-9]{8}$/i).parse(req.params.bookingCode);
  res.json({ success: true, data: await getPublicBookingManage(bookingCode) });
});

export const guestCancellationController = asyncHandler(async (req: Request, res: Response) => {
  const bookingCode = z.string().regex(/^CB-[A-Z0-9]{8}$/i).parse(req.params.bookingCode);
  const input = guestCancellationSchema.parse(req.body);
  res.status(201).json({ success: true, data: await requestGuestBookingCancellation(bookingCode, input.email, input.reason) });
});

export const stripeWebhookController = asyncHandler(async (req: Request, res: Response) => {
  if (!Buffer.isBuffer(req.body)) throw new Error("Stripe webhook requires a raw body");
  await handleStripeWebhook(req.body, req.header("stripe-signature"));
  res.json({ received: true });
});
