import { BookingStatus } from "../../generated/prisma/client.js";
import { prisma } from "../../config/database.js";
import { AppError } from "../../common/errors/app-error.js";
import { trySendCancellationEmail } from "./booking-emails.service.js";

function maskName(value: string) {
  return value.split(/\s+/).filter(Boolean).map((part) => `${part[0]}${"•".repeat(Math.max(2, Math.min(part.length - 1, 6)))}`).join(" ");
}

function maskEmail(value: string) {
  const [local = "", domain = ""] = value.split("@");
  return `${local.slice(0, 1)}${"•".repeat(Math.max(3, Math.min(local.length - 1, 8)))}@${domain}`;
}

function maskPhone(value: string | null) {
  if (!value) return null;
  return `${"•".repeat(Math.max(4, value.length - 2))}${value.slice(-2)}`;
}

export async function getPublicBookingManage(bookingCode: string) {
  const booking = await prisma.booking.findUnique({
    where: { bookingCode: bookingCode.toUpperCase() },
    include: {
      trip: { include: { route: { select: { name: true } }, vehicle: { select: { name: true } } } },
      seats: { orderBy: { seatNumber: "asc" } },
      cancellation: { select: { status: true, reason: true, createdAt: true, processedAt: true } },
    },
  });
  if (!booking || booking.userId) throw new AppError("BOOKING_NOT_FOUND", "Guest booking not found", 404);
  return {
    bookingCode: booking.bookingCode,
    status: booking.status,
    customerName: maskName(booking.customerName),
    customerEmail: maskEmail(booking.customerEmail),
    customerPhone: maskPhone(booking.customerPhone),
    boardingStopName: booking.boardingStopName,
    droppingStopName: booking.droppingStopName,
    totalAmount: booking.totalAmount,
    currency: booking.currency,
    trip: {
      startsAt: booking.trip.startsAt,
      endsAt: booking.trip.endsAt,
      timeZone: booking.trip.timeZone,
      route: booking.trip.route,
      vehicle: booking.trip.vehicle,
    },
    seats: booking.seats.map((seat) => ({ seatNumber: seat.seatNumber, seatType: seat.seatType })),
    cancellation: booking.cancellation,
  };
}

export async function requestGuestBookingCancellation(bookingCode: string, email: string, reason?: string) {
  const booking = await prisma.booking.findUnique({
    where: { bookingCode: bookingCode.toUpperCase() },
    include: { cancellation: true },
  });
  if (!booking || booking.userId || booking.customerEmail.toLowerCase() !== email.toLowerCase()) {
    throw new AppError("BOOKING_NOT_FOUND", "We could not verify that guest booking. Check the reference and email.", 404);
  }
  if (booking.status !== BookingStatus.CONFIRMED) throw new AppError("BOOKING_NOT_CANCELLABLE", "Only confirmed bookings can be cancelled", 409);
  if (booking.cancellation) throw new AppError("CANCELLATION_ALREADY_REQUESTED", "A cancellation request already exists", 409);
  const cancellation = await prisma.cancellation.create({ data: { bookingId: booking.id, reason: reason?.trim() || null } });
  await trySendCancellationEmail(booking.id);
  return { status: cancellation.status, reason: cancellation.reason, createdAt: cancellation.createdAt };
}
