import { randomBytes } from "node:crypto";
import { BookingStatus, Prisma, TripSeatSegmentStatus, TripStatus, SeatLockStatus } from "../../generated/prisma/client.js";
import { prisma } from "../../config/database.js";
import { AppError } from "../../common/errors/app-error.js";
import { generateTripsFromTemplate } from "../trips/trip-templates.service.js";

function bookingCode() { return `CB-${randomBytes(4).toString("hex").toUpperCase()}`; }

export async function materializePublicTrip(templateId: string, date: string) {
  await generateTripsFromTemplate(templateId, date, date);
  const start = new Date(`${date}T00:00:00.000Z`);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  const trip = await prisma.trip.findFirst({ where: { templateId, startsAt: { gte: new Date(start.getTime() - 24 * 60 * 60 * 1000), lt: new Date(end.getTime() + 24 * 60 * 60 * 1000) }, status: { in: [TripStatus.SCHEDULED, TripStatus.BOARDING] } }, orderBy: { startsAt: "asc" } });
  if (!trip) throw new AppError("TRIP_UNAVAILABLE", "This departure is no longer available", 409);
  return trip;
}

export async function createGuestSeatHold(input: {
  tripId: string; seatIds: string[]; fromStopIndex: number; toStopIndex: number;
  customerName: string; customerEmail: string; customerPhone?: string | undefined;
  userId?: string;
}) {
  return prisma.$transaction(async tx => {
    const now = new Date();
    await tx.tripSeatSegment.updateMany({ where: { status: TripSeatSegmentStatus.LOCKED, lock: { status: SeatLockStatus.ACTIVE, expiresAt: { lte: now } } }, data: { status: TripSeatSegmentStatus.AVAILABLE, lockId: null } });
    await tx.seatLock.updateMany({ where: { status: SeatLockStatus.ACTIVE, expiresAt: { lte: now } }, data: { status: SeatLockStatus.EXPIRED, releasedAt: now } });

    const trip = await tx.trip.findUnique({ where: { id: input.tripId }, include: { stops: { orderBy: { stopIndex: "asc" } }, fares: true, vehicle: { include: { seats: { where: { isActive: true, isBookable: true } } } } } });
    if (!trip || (trip.status !== TripStatus.SCHEDULED && trip.status !== TripStatus.BOARDING) || trip.startsAt <= now) throw new AppError("TRIP_UNAVAILABLE", "This trip is no longer available for booking", 409);
    if (!input.seatIds.length || new Set(input.seatIds).size !== input.seatIds.length) throw new AppError("INVALID_SEATS", "Choose one or more distinct seats", 400);
    if (input.fromStopIndex < 0 || input.toStopIndex >= trip.stops.length || input.fromStopIndex >= input.toStopIndex) throw new AppError("INVALID_JOURNEY", "Choose valid boarding and destination stops", 400);
    const seats = trip.vehicle.seats.filter(seat => input.seatIds.includes(seat.id));
    if (seats.length !== input.seatIds.length) throw new AppError("INVALID_SEATS", "One or more selected seats are unavailable", 409);

    const farePrices = seats.map(seat => {
      const fare = trip.fares.find(f => f.fromStopIndex === input.fromStopIndex && f.toStopIndex === input.toStopIndex && f.seatType === seat.seatType) ?? trip.fares.find(f => f.fromStopIndex === input.fromStopIndex && f.toStopIndex === input.toStopIndex && f.seatType === null);
      if (!fare) throw new AppError("FARE_UNAVAILABLE", "Fare is not available for this seat and journey", 409);
      return { seat, unit: new Prisma.Decimal(fare.amount).mul(new Prisma.Decimal(seat.priceMultiplier)) };
    });
    const segmentIndices = Array.from({ length: input.toStopIndex - input.fromStopIndex }, (_, i) => input.fromStopIndex + i);
    const inventory = await tx.tripSeatSegment.findMany({ where: { tripId: trip.id, vehicleSeatId: { in: input.seatIds }, segmentIndex: { in: segmentIndices }, status: TripSeatSegmentStatus.AVAILABLE }, select: { id: true } });
    if (inventory.length !== input.seatIds.length * segmentIndices.length) throw new AppError("SEATS_UNAVAILABLE", "One or more seats were just taken. Please choose again.", 409);

    const subtotal = farePrices.reduce((total, item) => total.add(item.unit), new Prisma.Decimal(0));
    const expiresAt = new Date(now.getTime() + 10 * 60 * 1000);
    const booking = await tx.booking.create({ data: { bookingCode: bookingCode(), tripId: trip.id, ...(input.userId ? { userId: input.userId } : {}), fromStopIndex: input.fromStopIndex, toStopIndex: input.toStopIndex, boardingStopName: trip.stops[input.fromStopIndex]!.name, droppingStopName: trip.stops[input.toStopIndex]!.name, customerName: input.customerName, customerEmail: input.customerEmail.toLowerCase(), customerPhone: input.customerPhone ?? null, status: BookingStatus.PENDING_PAYMENT, currency: trip.currency, subtotal, totalAmount: subtotal, expiresAt } });
    const lock = await tx.seatLock.create({ data: { tripId: trip.id, bookingId: booking.id, status: SeatLockStatus.ACTIVE, expiresAt } });
    const bookingSeats = await Promise.all(farePrices.map(item => tx.bookingSeat.create({ data: { bookingId: booking.id, vehicleSeatId: item.seat.id, seatNumber: item.seat.seatNumber, seatLabel: item.seat.label, seatType: item.seat.seatType, fromStopIndex: input.fromStopIndex, toStopIndex: input.toStopIndex, unitPrice: item.unit, lineTotal: item.unit, currency: trip.currency } })));
    const changed = await tx.tripSeatSegment.updateMany({ where: { id: { in: inventory.map(row => row.id) }, status: TripSeatSegmentStatus.AVAILABLE }, data: { status: TripSeatSegmentStatus.LOCKED, lockId: lock.id } });
    if (changed.count !== inventory.length) throw new AppError("SEATS_UNAVAILABLE", "One or more seats were just taken. Please choose again.", 409);
    return { bookingId: booking.id, bookingCode: booking.bookingCode, expiresAt, subtotal: booking.subtotal, currency: booking.currency, seats: bookingSeats.map(seat => ({ seatNumber: seat.seatNumber, unitPrice: seat.unitPrice })) };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}
