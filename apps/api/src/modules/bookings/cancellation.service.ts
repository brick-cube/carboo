import { BookingStatus, CancellationStatus, Prisma, TripSeatSegmentStatus, TripStatus } from "../../generated/prisma/client.js";
import { prisma } from "../../config/database.js";
import { AppError } from "../../common/errors/app-error.js";
import { trySendCancellationEmail } from "./booking-emails.service.js";

type CancelBookingInput = {
  bookingId?: string;
  bookingCode?: string;
  userId?: string;
  guestEmail?: string;
  reason?: string;
};

export async function cancelBookingImmediately(input: CancelBookingInput) {
  if (!input.bookingId && !input.bookingCode) {
    throw new AppError("BOOKING_NOT_FOUND", "A booking reference is required", 404);
  }
  const result = await prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findFirst({
      where: {
        ...(input.bookingId ? { id: input.bookingId } : { bookingCode: input.bookingCode!.toUpperCase() }),
        ...(input.userId ? { userId: input.userId } : { userId: null }),
        ...(input.guestEmail ? { customerEmail: { equals: input.guestEmail, mode: "insensitive" } } : {}),
      },
      include: { trip: { select: { startsAt: true, status: true } }, seats: { select: { id: true } }, cancellation: true },
    });
    if (!booking) {
      throw new AppError("BOOKING_NOT_FOUND", "Booking could not be found or verified", 404);
    }
    if (booking.status !== BookingStatus.CONFIRMED) {
      throw new AppError("BOOKING_NOT_CANCELLABLE", "Only confirmed bookings can be cancelled", 409);
    }
    if (
      booking.trip.startsAt <= new Date() ||
      (booking.trip.status !== TripStatus.SCHEDULED && booking.trip.status !== TripStatus.BOARDING)
    ) {
      throw new AppError("TRIP_ALREADY_STARTED", "A booking can no longer be cancelled after its trip has started", 409);
    }

    const cancelledAt = new Date();
    const updatedBooking = await tx.booking.updateMany({
      where: { id: booking.id, status: BookingStatus.CONFIRMED },
      data: { status: BookingStatus.CANCELLED, cancelledAt },
    });
    if (updatedBooking.count !== 1) {
      throw new AppError("BOOKING_NOT_CANCELLABLE", "This booking has already changed", 409);
    }

    const cancellation = booking.cancellation
      ? await tx.cancellation.update({
          where: { id: booking.cancellation.id },
          data: {
            status: CancellationStatus.APPROVED,
            processedAt: cancelledAt,
            processedById: null,
            notificationSentAt: null,
            ...(input.reason?.trim() ? { reason: input.reason.trim() } : {}),
          },
        })
      : await tx.cancellation.create({
          data: {
            bookingId: booking.id,
            status: CancellationStatus.APPROVED,
            processedAt: cancelledAt,
            reason: input.reason?.trim() || null,
          },
        });

    if (booking.seats.length) {
      await tx.tripSeatSegment.updateMany({
        where: {
          bookingSeatId: { in: booking.seats.map((seat) => seat.id) },
          status: TripSeatSegmentStatus.BOOKED,
        },
        data: { status: TripSeatSegmentStatus.AVAILABLE, bookingSeatId: null, lockId: null },
      });
    }

    return { bookingId: booking.id, cancellation };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

  await trySendCancellationEmail(result.bookingId);
  return result.cancellation;
}
