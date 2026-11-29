import { prisma } from "../../config/database.js";
import { AppError } from "../../common/errors/app-error.js";
import { cancelBookingImmediately } from "./cancellation.service.js";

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
    boardingLocation: booking.boardingLocation,
    droppingLocation: booking.droppingLocation,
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
  const cancellation = await cancelBookingImmediately({
    bookingCode,
    guestEmail: email,
    ...(reason !== undefined ? { reason } : {}),
  });
  return { status: cancellation.status, reason: cancellation.reason, createdAt: cancellation.createdAt };
}
