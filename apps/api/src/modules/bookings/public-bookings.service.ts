import { randomBytes } from "node:crypto";
import { BookingStatus, Prisma, TripSeatSegmentStatus, TripStatus, SeatLockStatus } from "../../generated/prisma/client.js";
import { prisma } from "../../config/database.js";
import { AppError } from "../../common/errors/app-error.js";
import { generateTripsFromTemplate } from "../trips/trip-templates.service.js";

function bookingCode() { return `CB-${randomBytes(4).toString("hex").toUpperCase()}`; }

function localDateTimeToUtc(date: string, time: string, timeZone: string) {
  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute] = time.split(":").map(Number);
  const target = Date.UTC(year!, month! - 1, day!, hour!, minute!);
  let guess = target;
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  });
  for (let i = 0; i < 4; i++) {
    const parts = Object.fromEntries(formatter.formatToParts(new Date(guess)).map(part => [part.type, part.value]));
    const represented = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day), Number(parts.hour), Number(parts.minute));
    guess += target - represented;
  }
  return new Date(guess);
}

export async function materializePublicTrip(templateId: string, date: string) {
  const generation = await generateTripsFromTemplate(templateId, date, date);
  if (generation.generated[0]) return { id: generation.generated[0].id };

  const start = new Date(`${date}T00:00:00.000Z`);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  const candidates = await prisma.trip.findMany({ where: { templateId, startsAt: { gte: new Date(start.getTime() - 24 * 60 * 60 * 1000), lt: new Date(end.getTime() + 24 * 60 * 60 * 1000) }, status: { in: [TripStatus.SCHEDULED, TripStatus.BOARDING] } }, select: { id: true, startsAt: true, timeZone: true }, orderBy: { startsAt: "asc" } });
  const existingTrip = candidates.find(candidate =>
    new Intl.DateTimeFormat("en-CA", { timeZone: candidate.timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(candidate.startsAt) === date,
  );
  if (existingTrip) return { id: existingTrip.id };

  const template = await prisma.tripTemplate.findUnique({
    where: { id: templateId },
    select: { vehicleId: true, departureTime: true, arrivalTime: true, arrivalDayOffset: true, timeZone: true },
  });
  if (template) {
    const startsAt = localDateTimeToUtc(date, template.departureTime, template.timeZone);
    const arrivalDate = new Date(`${date}T00:00:00.000Z`);
    arrivalDate.setUTCDate(arrivalDate.getUTCDate() + template.arrivalDayOffset);
    const arrivalDateString = arrivalDate.toISOString().slice(0, 10);
    const endsAt = localDateTimeToUtc(arrivalDateString, template.arrivalTime, template.timeZone);
    const conflict = await prisma.trip.findFirst({
      where: {
        vehicleId: template.vehicleId,
        status: { not: TripStatus.CANCELLED },
        startsAt: { lt: endsAt },
        endsAt: { gt: startsAt },
      },
      select: { id: true },
    });
    if (conflict) {
      throw new AppError("TRIP_UNAVAILABLE", "The vehicle is already assigned to another trip during this departure. Refresh your search and choose another ride.", 409);
    }
  }

  throw new AppError("TRIP_UNAVAILABLE", "This departure is no longer available", 409);
}

export async function createGuestSeatHold(input: {
  tripId: string; seatIds: string[]; fromStopIndex: number; toStopIndex: number;
  baggageItems?: { baggageOptionId: string; quantity: number }[];
  customerName: string; customerEmail: string; customerPhone?: string | undefined;
  boardingLocation?: string; droppingLocation?: string;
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
    const boardingStop = trip.stops[input.fromStopIndex]!;
    const droppingStop = trip.stops[input.toStopIndex]!;
    const validateLocation = (value: string | undefined, locations: string[], stopName: string, required: boolean) => {
      if (required && locations.length && !value) {
        throw new AppError("STOP_LOCATION_REQUIRED", `Choose a pickup location for ${stopName}`, 400);
      }
      if (value && !locations.includes(value)) {
        throw new AppError("INVALID_STOP_LOCATION", `That pickup location is not available in ${stopName}`, 400);
      }
      return value ?? null;
    };
    const boardingLocation = validateLocation(input.boardingLocation, boardingStop.pickupLocations, boardingStop.name, true);
    const droppingLocation = validateLocation(input.droppingLocation, droppingStop.pickupLocations, droppingStop.name, false);
    const seats = trip.vehicle.seats.filter(seat => input.seatIds.includes(seat.id));
    if (seats.length !== input.seatIds.length) throw new AppError("INVALID_SEATS", "One or more selected seats are unavailable", 409);

    const requestedBaggage = input.baggageItems ?? [];
    if (new Set(requestedBaggage.map(item => item.baggageOptionId)).size !== requestedBaggage.length) {
      throw new AppError("INVALID_BAGGAGE", "Each baggage option can only be selected once with a quantity", 400);
    }
    const baggageOptions = requestedBaggage.length
      ? await tx.baggageOption.findMany({ where: { id: { in: requestedBaggage.map(item => item.baggageOptionId) }, isActive: true } })
      : [];
    if (baggageOptions.length !== requestedBaggage.length) throw new AppError("BAGGAGE_OPTION_UNAVAILABLE", "A baggage option is no longer available. Refresh and choose again.", 409);
    if (baggageOptions.some(option => option.currency !== trip.currency)) throw new AppError("BAGGAGE_CURRENCY_MISMATCH", "Baggage pricing currency does not match this trip.", 409);
    const selectedBaggage = requestedBaggage.map(item => {
      const option = baggageOptions.find(candidate => candidate.id === item.baggageOptionId)!;
      if (Number(option.price) <= 0) throw new AppError("INVALID_BAGGAGE", "Only paid baggage add-ons can be selected here", 400);
      const lineTotal = new Prisma.Decimal(option.price).mul(item.quantity);
      return { option, quantity: item.quantity, lineTotal };
    });

    const farePrices = seats.map(seat => {
      const fare = trip.fares.find(f => f.fromStopIndex === input.fromStopIndex && f.toStopIndex === input.toStopIndex && f.seatType === seat.seatType) ?? trip.fares.find(f => f.fromStopIndex === input.fromStopIndex && f.toStopIndex === input.toStopIndex && f.seatType === null);
      if (!fare) throw new AppError("FARE_UNAVAILABLE", "Fare is not available for this seat and journey", 409);
      return { seat, unit: new Prisma.Decimal(fare.amount).mul(new Prisma.Decimal(seat.priceMultiplier)) };
    });
    const segmentIndices = Array.from({ length: input.toStopIndex - input.fromStopIndex }, (_, i) => input.fromStopIndex + i);
    const inventory = await tx.tripSeatSegment.findMany({ where: { tripId: trip.id, vehicleSeatId: { in: input.seatIds }, segmentIndex: { in: segmentIndices }, status: TripSeatSegmentStatus.AVAILABLE }, select: { id: true } });
    if (inventory.length !== input.seatIds.length * segmentIndices.length) throw new AppError("SEATS_UNAVAILABLE", "One or more seats were just taken. Please choose again.", 409);

    const subtotal = farePrices.reduce((total, item) => total.add(item.unit), new Prisma.Decimal(0));
    const baggageTotal = selectedBaggage.reduce((sum, item) => sum.add(item.lineTotal), new Prisma.Decimal(0));
    const totalAmount = subtotal.add(baggageTotal);
    const expiresAt = new Date(now.getTime() + 5 * 60 * 1000);
    const booking = await tx.booking.create({ data: { bookingCode: bookingCode(), tripId: trip.id, ...(input.userId ? { userId: input.userId } : {}), fromStopIndex: input.fromStopIndex, toStopIndex: input.toStopIndex, boardingStopName: boardingStop.name, droppingStopName: droppingStop.name, boardingLocation, droppingLocation, customerName: input.customerName, customerEmail: input.customerEmail.toLowerCase(), customerPhone: input.customerPhone ?? null, status: BookingStatus.PENDING_PAYMENT, currency: trip.currency, subtotal, totalAmount, baggageWeightKg: 10, baggagePricePerPassenger: new Prisma.Decimal(0), baggageTotal, expiresAt, baggageItems: { create: selectedBaggage.map(item => ({ baggageOptionId: item.option.id, weightKg: item.option.weightKg, pricePerItem: item.option.price, quantity: item.quantity, lineTotal: item.lineTotal, currency: item.option.currency })) } } });
    const lock = await tx.seatLock.create({ data: { tripId: trip.id, bookingId: booking.id, status: SeatLockStatus.ACTIVE, expiresAt } });
    const bookingSeats = await Promise.all(farePrices.map(item => tx.bookingSeat.create({ data: { bookingId: booking.id, vehicleSeatId: item.seat.id, seatNumber: item.seat.seatNumber, seatLabel: item.seat.label, seatType: item.seat.seatType, fromStopIndex: input.fromStopIndex, toStopIndex: input.toStopIndex, unitPrice: item.unit, lineTotal: item.unit, currency: trip.currency } })));
    const changed = await tx.tripSeatSegment.updateMany({ where: { id: { in: inventory.map(row => row.id) }, status: TripSeatSegmentStatus.AVAILABLE }, data: { status: TripSeatSegmentStatus.LOCKED, lockId: lock.id } });
    if (changed.count !== inventory.length) throw new AppError("SEATS_UNAVAILABLE", "One or more seats were just taken. Please choose again.", 409);
    return { bookingId: booking.id, bookingCode: booking.bookingCode, expiresAt, subtotal: booking.subtotal, includedBaggageKgPerPassenger: 10, baggageItems: selectedBaggage.map(item => ({ weightKg: item.option.weightKg, quantity: item.quantity, pricePerItem: item.option.price, lineTotal: item.lineTotal })), baggageTotal: booking.baggageTotal, totalAmount: booking.totalAmount, currency: booking.currency, seats: bookingSeats.map(seat => ({ seatNumber: seat.seatNumber, unitPrice: seat.unitPrice })) };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}
