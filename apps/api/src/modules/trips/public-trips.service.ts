import { TripStatus, TripTemplateStatus } from "../../generated/prisma/client.js";
import { prisma } from "../../config/database.js";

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
    const parts = Object.fromEntries(formatter.formatToParts(new Date(guess)).map(x => [x.type, x.value]));
    const represented = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day), Number(parts.hour), Number(parts.minute));
    guess += target - represented;
  }
  return new Date(guess);
}

function isScheduled(template: { recurrenceType: string; weekdays: number[]; startsOn: Date; endsOn: Date | null }, date: string) {
  const utcDay = new Date(`${date}T00:00:00.000Z`).getUTCDay();
  const start = template.startsOn.toISOString().slice(0, 10);
  const end = template.endsOn?.toISOString().slice(0, 10);
  return date >= start && (!end || date <= end) &&
    (template.recurrenceType === "DAILY" || template.weekdays.includes(utcDay));
}

const normalize = (value: string) => value.trim().toLocaleLowerCase("en-CA");

type StopTiming = {
  arrivalOffsetMinutes?: number | null;
  departureOffsetMinutes?: number | null;
  pickupSchedules?: unknown;
  scheduledArrivalAt?: Date | null;
  scheduledDepartureAt?: Date | null;
};

function stopTimeFromTripStart(
  tripStart: Date,
  stop: StopTiming | undefined,
  direction: "arrival" | "departure",
  fallback: Date,
) {
  if (!stop) return fallback;
  const offsetKey = direction === "arrival" ? "arrivalOffsetMinutes" : "departureOffsetMinutes";
  const firstPickup = Array.isArray(stop.pickupSchedules)
    ? stop.pickupSchedules[0]
    : undefined;
  const pickupOffset = firstPickup && typeof firstPickup === "object" && !Array.isArray(firstPickup)
    ? (firstPickup as Record<string, unknown>)[offsetKey]
    : undefined;
  const offset = typeof pickupOffset === "number"
    ? pickupOffset
    : stop[offsetKey];
  if (typeof offset === "number" && Number.isFinite(offset)) {
    return new Date(tripStart.getTime() + offset * 60_000);
  }

  const scheduled = direction === "arrival" ? stop.scheduledArrivalAt : stop.scheduledDepartureAt;
  return scheduled ?? fallback;
}

export async function getPublicRoutes() {
  const routes = await prisma.route.findMany({
    where: { status: "ACTIVE" },
    select: { id: true, name: true, description: true, stops: { orderBy: { stopIndex: "asc" }, select: { id: true, stopIndex: true, name: true, pickupLocations: true } }, _count: { select: { trips: true, tripTemplates: true } } },
    orderBy: { name: "asc" },
  });
  return routes.sort((a, b) => (b._count.trips + b._count.tripTemplates) - (a._count.trips + a._count.tripTemplates));
}

export async function searchPublicTrips(input: { date: string; from: string; to: string; passengers: number }) {
  const dayStart = new Date(`${input.date}T00:00:00.000Z`);
  const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);
  const [trips, templates] = await Promise.all([
    prisma.trip.findMany({
      where: { status: { not: TripStatus.CANCELLED }, startsAt: { lt: new Date(dayEnd.getTime() + 24 * 60 * 60 * 1000) }, endsAt: { gt: new Date(Math.max(Date.now(), dayStart.getTime() - 24 * 60 * 60 * 1000)) } },
      include: { route: { select: { id: true, name: true } }, vehicle: { select: { id: true, name: true, vehicleType: true, images: true, seats: { where: { isActive: true, isBookable: true }, select: { id: true } } } }, stops: { orderBy: { stopIndex: "asc" } }, fares: true, seatSegments: { select: { vehicleSeatId: true, segmentIndex: true, status: true, lock: { select: { expiresAt: true } } } } },
    }),
    prisma.tripTemplate.findMany({
      where: { status: TripTemplateStatus.ACTIVE, startsOn: { lte: dayStart }, OR: [{ endsOn: null }, { endsOn: { gte: dayStart } }], route: { status: "ACTIVE" }, vehicle: { status: "ACTIVE" } },
      include: { route: { select: { id: true, name: true } }, vehicle: { select: { id: true, name: true, vehicleType: true, images: true, seats: { where: { isActive: true, isBookable: true }, select: { id: true } } } }, stops: { orderBy: { stopIndex: "asc" } }, fares: true },
    }),
  ]);

  const results: Array<Record<string, unknown> & { startsAt: Date; fare: number }> = [];
  const routeMatch = (stops: Array<{ name: string }>) => {
    const fromIndex = stops.findIndex(stop => normalize(stop.name) === normalize(input.from));
    const toIndex = stops.findIndex((stop, index) => index > fromIndex && normalize(stop.name) === normalize(input.to));
    return fromIndex >= 0 && toIndex > fromIndex ? { fromIndex, toIndex } : null;
  };

  for (const trip of trips) {
    if (trip.status !== TripStatus.SCHEDULED && trip.status !== TripStatus.BOARDING) continue;
    const zonedDate = new Intl.DateTimeFormat("en-CA", { timeZone: trip.timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(trip.startsAt);
    if (zonedDate !== input.date) continue;
    const route = routeMatch(trip.stops);
    if (!route) continue;
    const matchingFares = trip.fares.filter(f => f.fromStopIndex === route.fromIndex && f.toStopIndex === route.toIndex);
    const defaultFare = matchingFares.find((item) => !item.seatType);
    const fare = defaultFare
      ? Number(defaultFare.amount)
      : matchingFares.length
        ? Math.min(...matchingFares.map(f => Number(f.amount)))
        : null;
    if (fare === null) continue;
    const seatsPerSegment = Array.from({ length: route.toIndex - route.fromIndex }, (_, offset) => {
      const segment = route.fromIndex + offset;
      return new Set(trip.seatSegments.filter(s => s.segmentIndex === segment && (s.status === "AVAILABLE" || (s.status === "LOCKED" && s.lock?.expiresAt && s.lock.expiresAt <= new Date()))).map(s => s.vehicleSeatId)).size;
    });
    const availableSeats = Math.min(...seatsPerSegment);
    if (availableSeats < input.passengers) continue;
    const segmentStartsAt = stopTimeFromTripStart(trip.startsAt, trip.stops[route.fromIndex], "departure", trip.startsAt);
    const segmentEndsAt = stopTimeFromTripStart(trip.startsAt, trip.stops[route.toIndex], "arrival", trip.endsAt);
    results.push({ id: trip.id, kind: "trip", tripId: trip.id, routeId: trip.route?.id, routeName: trip.route?.name, vehicleName: trip.vehicle.name, vehicleType: trip.vehicle.vehicleType, vehicleImage: Array.isArray(trip.vehicle.images) ? trip.vehicle.images.find((image): image is string => typeof image === "string") ?? null : null, startsAt: segmentStartsAt, endsAt: segmentEndsAt, timeZone: trip.timeZone, fromStop: trip.stops[route.fromIndex]?.name, toStop: trip.stops[route.toIndex]?.name, fromStopIndex: route.fromIndex, toStopIndex: route.toIndex, fare, currency: defaultFare?.currency ?? matchingFares[0]?.currency ?? "CAD", availableSeats, passengers: input.passengers, status: trip.status, templateId: trip.templateId });
  }

  for (const template of templates) {
    if (!isScheduled(template, input.date)) continue;
    const startsAt = localDateTimeToUtc(input.date, template.departureTime, template.timeZone);
    if (startsAt <= new Date()) continue;
    const existing = trips.find(t => t.templateId === template.id && Math.abs(t.startsAt.getTime() - startsAt.getTime()) < 60_000);
    if (existing) continue;
    const route = routeMatch(template.stops);
    if (!route) continue;
    const matchingFares = template.fares.filter(f => f.fromStopIndex === route.fromIndex && f.toStopIndex === route.toIndex);
    const defaultFare = matchingFares.find((item) => !item.seatType);
    const fare = defaultFare
      ? Number(defaultFare.amount)
      : matchingFares.length
        ? Math.min(...matchingFares.map(f => Number(f.amount)))
        : null;
    if (fare === null || template.vehicle.seats.length < input.passengers) continue;
    const arrivalDate = new Date(`${input.date}T00:00:00.000Z`);
    arrivalDate.setUTCDate(arrivalDate.getUTCDate() + template.arrivalDayOffset);
    const arrivalDateString = arrivalDate.toISOString().slice(0, 10);
    const endsAt = localDateTimeToUtc(arrivalDateString, template.arrivalTime, template.timeZone);
    const vehicleConflict = trips.some(trip =>
      trip.vehicle.id === template.vehicle.id &&
      trip.startsAt < endsAt &&
      trip.endsAt > startsAt,
    );
    if (vehicleConflict) continue;
    const segmentStartsAt = stopTimeFromTripStart(startsAt, template.stops[route.fromIndex], "departure", startsAt);
    const segmentEndsAt = stopTimeFromTripStart(startsAt, template.stops[route.toIndex], "arrival", endsAt);
    results.push({ id: `template:${template.id}:${input.date}`, kind: "template", templateId: template.id, date: input.date, routeId: template.route.id, routeName: template.route.name, vehicleName: template.vehicle.name, vehicleType: template.vehicle.vehicleType, vehicleImage: Array.isArray(template.vehicle.images) ? template.vehicle.images.find((image): image is string => typeof image === "string") ?? null : null, startsAt: segmentStartsAt, endsAt: segmentEndsAt, timeZone: template.timeZone, fromStop: template.stops[route.fromIndex]?.name, toStop: template.stops[route.toIndex]?.name, fromStopIndex: route.fromIndex, toStopIndex: route.toIndex, fare, currency: defaultFare?.currency ?? matchingFares[0]?.currency ?? template.defaultCurrency, availableSeats: template.vehicle.seats.length, passengers: input.passengers, status: "SCHEDULED" });
  }

  // Relevance first, then predictable departure order. Never return arbitrary/random listings.
  return results.sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime() || a.fare - b.fare);
}

export async function getPublicTripDetails(id: string) {
  if (id.startsWith("template:")) {
    const [, templateId, date] = id.split(":");
    if (!templateId || !date) return null;
    return prisma.tripTemplate.findUnique({
      where: { id: templateId },
      include: { route: { select: { id: true, name: true } }, vehicle: { select: { id: true, name: true, vehicleType: true, images: true, seatConfiguration: { select: { canvasWidth: true, canvasHeight: true, elements: true, seats: { orderBy: { seatNumber: "asc" } } } }, seats: { orderBy: { seatNumber: "asc" } } } }, stops: { orderBy: { stopIndex: "asc" } }, fares: { orderBy: [{ fromStopIndex: "asc" }, { toStopIndex: "asc" }] } },
    }).then(async template => {
      if (!template || !isScheduled(template, date)) return null;

      // Once a customer materializes this template date, expose its live seat
      // segments to every other customer viewing the same template URL.
      const expectedStartsAt = localDateTimeToUtc(date, template.departureTime, template.timeZone);
      const expectedArrivalDate = new Date(`${date}T00:00:00.000Z`);
      expectedArrivalDate.setUTCDate(expectedArrivalDate.getUTCDate() + template.arrivalDayOffset);
      const expectedEndsAt = localDateTimeToUtc(
        expectedArrivalDate.toISOString().slice(0, 10),
        template.arrivalTime,
        template.timeZone,
      );
      const materializedTrip = await prisma.trip.findFirst({
        where: {
          templateId,
          startsAt: {
            gte: new Date(expectedStartsAt.getTime() - 60_000),
            lte: new Date(expectedStartsAt.getTime() + 60_000),
          },
          status: { in: [TripStatus.SCHEDULED, TripStatus.BOARDING] },
        },
        include: { route: { select: { id: true, name: true } }, vehicle: { select: { id: true, name: true, vehicleType: true, images: true, seatConfiguration: { select: { canvasWidth: true, canvasHeight: true, elements: true, seats: { orderBy: { seatNumber: "asc" } } } }, seats: { orderBy: { seatNumber: "asc" } } } }, stops: { orderBy: { stopIndex: "asc" } }, fares: { orderBy: [{ fromStopIndex: "asc" }, { toStopIndex: "asc" }] }, seatSegments: { include: { vehicleSeat: true, lock: { select: { expiresAt: true } } }, orderBy: [{ segmentIndex: "asc" }] } },
      });

      return materializedTrip
        ? { ...materializedTrip, kind: "trip" as const }
        : { ...template, date, startsAt: expectedStartsAt, endsAt: expectedEndsAt, kind: "template" as const };
    });
  }
  return prisma.trip.findFirst({
    where: { id, status: { in: [TripStatus.SCHEDULED, TripStatus.BOARDING] }, endsAt: { gt: new Date() } },
    include: { route: { select: { id: true, name: true } }, vehicle: { select: { id: true, name: true, vehicleType: true, images: true, seatConfiguration: { select: { canvasWidth: true, canvasHeight: true, elements: true, seats: { orderBy: { seatNumber: "asc" } } } }, seats: { orderBy: { seatNumber: "asc" } } } }, stops: { orderBy: { stopIndex: "asc" } }, fares: { orderBy: [{ fromStopIndex: "asc" }, { toStopIndex: "asc" }] }, seatSegments: { include: { vehicleSeat: true, lock: { select: { expiresAt: true } } }, orderBy: [{ segmentIndex: "asc" }] } },
  }).then(trip => trip && ({ ...trip, kind: "trip" as const }));
}
