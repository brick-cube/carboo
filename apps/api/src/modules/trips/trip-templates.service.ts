
import { Prisma, TripTemplateStatus, TripStatus, VehicleStatus, RouteStatus, RecurrenceType } from "../../generated/prisma/client.js";
import { prisma } from "../../config/database.js";
import { AppError } from "../../common/errors/app-error.js";
import { createTrip } from "./trips.service.js";
import type {
  CreateTripTemplateInput,
  UpdateTripTemplateInput,
} from "./trip-templates.validation.js";

function dateString(value: Date | string) {
  return typeof value === "string"
    ? value.slice(0, 10)
    : value.toISOString().slice(0, 10);
}

function dateFromString(value: string) {
  return new Date(`${value}T00:00:00.000Z`);
}

function localDateTimeToUtc(
  date: string,
  time: string,
  timeZone: string,
): Date {
  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute] = time.split(":").map(Number);

  const target = Date.UTC(year!, month! - 1, day!, hour!, minute!, 0);
  let guess = target;

  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });

  // Recalculate the UTC instant until it represents the requested
  // wall-clock time in the specified timezone.
  for (let i = 0; i < 4; i++) {
    const parts = formatter.formatToParts(new Date(guess));
    const values = Object.fromEntries(
      parts.map((part) => [part.type, part.value]),
    );

    const represented = Date.UTC(
      Number(values.year),
      Number(values.month) - 1,
      Number(values.day),
      Number(values.hour),
      Number(values.minute),
      Number(values.second),
    );

    guess += target - represented;
  }

  const result = new Date(guess);
  const check = Object.fromEntries(
    formatter.formatToParts(result).map((part) => [part.type, part.value]),
  );

  if (
    Number(check.year) !== year ||
    Number(check.month) !== month ||
    Number(check.day) !== day ||
    Number(check.hour) !== hour ||
    Number(check.minute) !== minute
  ) {
    throw new AppError(
      "INVALID_LOCAL_DEPARTURE_TIME",
      `The local departure time ${date} ${time} does not exist in ${timeZone}, possibly due to a daylight-saving transition`,
      400,
    );
  }

  return result;
}

function dateRange(fromDate: string, toDate: string) {
  const dates: string[] = [];
  const cursor = dateFromString(fromDate);
  const end = dateFromString(toDate);

  while (cursor <= end) {
    dates.push(dateString(cursor));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  return dates;
}

type PickupSchedule = {
  location: string;
  arrivalOffsetMinutes: number;
  departureOffsetMinutes: number;
};

function normalizePickupSchedules(value: Prisma.JsonValue | null | undefined): PickupSchedule[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry) => {
    if (entry === null || typeof entry !== "object" || Array.isArray(entry)) return [];
    const schedule = entry as {
      location?: unknown;
      arrivalOffsetMinutes?: unknown;
      departureOffsetMinutes?: unknown;
    };
    if (
      typeof schedule.location !== "string" ||
      schedule.location.trim().length < 2 ||
      typeof schedule.arrivalOffsetMinutes !== "number" ||
      typeof schedule.departureOffsetMinutes !== "number" ||
      !Number.isInteger(schedule.arrivalOffsetMinutes) ||
      !Number.isInteger(schedule.departureOffsetMinutes) ||
      schedule.arrivalOffsetMinutes < 0 ||
      schedule.departureOffsetMinutes < 0
    ) return [];
    return [{
      location: schedule.location.trim(),
      arrivalOffsetMinutes: schedule.arrivalOffsetMinutes,
      departureOffsetMinutes: schedule.departureOffsetMinutes,
    }];
  });
}

function isScheduledDate(
  date: string,
  recurrenceType: "DAILY" | "WEEKLY" | "CUSTOM",
  weekdays: number[],
) {
  if (recurrenceType === "DAILY") return true;

  const weekday = dateFromString(date).getUTCDay();
  return weekdays.includes(weekday);
}

type VehicleTemplateSchedule = {
  name: string;
  vehicleId: string;
  recurrenceType: "DAILY" | "WEEKLY" | "CUSTOM";
  weekdays: number[];
  startsOn: Date | string;
  endsOn: Date | string | null;
  departureTime: string;
  arrivalTime: string;
  arrivalDayOffset: number;
  timeZone: string;
};

function shiftDate(value: string, days: number) {
  const shifted = dateFromString(value);
  shifted.setUTCDate(shifted.getUTCDate() + days);
  return dateString(shifted);
}

function scheduleRunsOn(schedule: VehicleTemplateSchedule, date: string) {
  return (
    date >= dateString(schedule.startsOn) &&
    (!schedule.endsOn || date <= dateString(schedule.endsOn)) &&
    isScheduledDate(date, schedule.recurrenceType, schedule.weekdays)
  );
}

function occurrenceWindow(schedule: VehicleTemplateSchedule, date: string) {
  try {
    const startsAt = localDateTimeToUtc(date, schedule.departureTime, schedule.timeZone);
    const arrivalDate = shiftDate(date, schedule.arrivalDayOffset);
    const endsAt = localDateTimeToUtc(arrivalDate, schedule.arrivalTime, schedule.timeZone);
    return endsAt > startsAt ? { startsAt, endsAt } : null;
  } catch (error) {
    if (error instanceof AppError && error.code === "INVALID_LOCAL_DEPARTURE_TIME") return null;
    throw error;
  }
}

async function ensureVehicleTemplateAvailability(
  tx: Prisma.TransactionClient,
  schedule: VehicleTemplateSchedule,
  excludedTemplateId?: string,
) {
  const candidates = await tx.tripTemplate.findMany({
    where: {
      vehicleId: schedule.vehicleId,
      status: { not: TripTemplateStatus.ARCHIVED },
      ...(excludedTemplateId ? { id: { not: excludedTemplateId } } : {}),
    },
    select: {
      id: true,
      name: true,
      vehicleId: true,
      recurrenceType: true,
      weekdays: true,
      startsOn: true,
      endsOn: true,
      departureTime: true,
      arrivalTime: true,
      arrivalDayOffset: true,
      timeZone: true,
    },
  });

  const scheduleStart = dateString(schedule.startsOn);
  const scheduleEnd = schedule.endsOn ? dateString(schedule.endsOn) : null;

  for (const candidate of candidates) {
    const candidateStart = dateString(candidate.startsOn);
    const candidateEnd = candidate.endsOn ? dateString(candidate.endsOn) : null;
    const commonStart = scheduleStart > candidateStart ? scheduleStart : candidateStart;
    const finiteEnds = [scheduleEnd, candidateEnd].filter((end): end is string => !!end);
    const commonEnd = finiteEnds.length
      ? finiteEnds.reduce((earlier, end) => (end < earlier ? end : earlier))
      : null;

    // A journey can arrive up to seven days after departure, with timezone offsets
    // adding a calendar-day edge. Allow that edge when service date ranges do not meet.
    if (commonEnd && shiftDate(commonEnd, 8) < shiftDate(commonStart, 0)) continue;

    const scanStart = shiftDate(commonStart, -8);
    const scanLimit = shiftDate(commonStart, 400);
    const scanEnd = commonEnd && commonEnd < scanLimit ? shiftDate(commonEnd, 8) : scanLimit;
    const scheduleWindows: Array<{ startsAt: Date; endsAt: Date }> = [];
    const candidateWindows: Array<{ startsAt: Date; endsAt: Date }> = [];
    const cursor = dateFromString(scanStart);
    const end = dateFromString(scanEnd);

    while (cursor <= end) {
      const date = dateString(cursor);
      if (scheduleRunsOn(schedule, date)) {
        const window = occurrenceWindow(schedule, date);
        if (window) scheduleWindows.push(window);
      }
      if (scheduleRunsOn(candidate, date)) {
        const window = occurrenceWindow(candidate, date);
        if (window) candidateWindows.push(window);
      }
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }

    const overlapping = scheduleWindows.some((scheduledWindow) =>
      candidateWindows.some(
        (candidateWindow) =>
          scheduledWindow.startsAt < candidateWindow.endsAt &&
          candidateWindow.startsAt < scheduledWindow.endsAt,
      ),
    );

    if (overlapping) {
      throw new AppError(
        "VEHICLE_TEMPLATE_OVERLAP",
        `Vehicle is already assigned to the recurring service “${candidate.name}” during an overlapping departure window`,
        409,
      );
    }
  }
}

async function validateTemplateReferences(
  vehicleId: string,
  routeId: string,
  stops: CreateTripTemplateInput["stops"],
) {
  const [vehicle, route] = await Promise.all([
    prisma.vehicle.findUnique({
      where: { id: vehicleId },
      select: { id: true, status: true, seats: { where: { isActive: true, isBookable: true }, select: { id: true } } },
    }),
    prisma.route.findUnique({
      where: { id: routeId },
      include: { stops: { select: { id: true } } },
    }),
  ]);

  if (!vehicle) {
    throw new AppError("VEHICLE_NOT_FOUND", "Vehicle not found", 404);
  }

  if (vehicle.status !== VehicleStatus.ACTIVE) {
    throw new AppError("VEHICLE_NOT_ACTIVE", "Vehicle is not active", 400);
  }

  if (vehicle.seats.length === 0) {
    throw new AppError("NO_BOOKABLE_SEATS", "Vehicle has no bookable seats", 400);
  }

  if (!route) {
    throw new AppError("ROUTE_NOT_FOUND", "Route not found", 404);
  }

  if (route.status !== RouteStatus.ACTIVE) {
    throw new AppError("ROUTE_NOT_ACTIVE", "Route is not active", 400);
  }

  const routeStopIds = new Set(route.stops.map((stop) => stop.id));

  for (const stop of stops) {
    if (stop.routeStopId && !routeStopIds.has(stop.routeStopId)) {
      throw new AppError(
        "INVALID_ROUTE_STOP",
        "A template stop does not belong to the selected route",
        400,
      );
    }
  }
}

function mapTemplateStops(stops: CreateTripTemplateInput["stops"]) {
  return stops.map((stop, index) => ({
    stopIndex: index,
    routeStopId: stop.routeStopId ?? null,
    name: stop.name,
    latitude: stop.latitude ?? null,
    longitude: stop.longitude ?? null,
    pickupLocations: stop.pickupLocations ?? [],
    pickupSchedules: stop.pickupSchedules as Prisma.InputJsonValue,
    arrivalOffsetMinutes: stop.arrivalOffsetMinutes ?? null,
    departureOffsetMinutes: stop.departureOffsetMinutes ?? null,
  }));
}

function mapTemplateFares(fares: CreateTripTemplateInput["fares"]) {
  return fares.map((fare) => ({
    fromStopIndex: fare.fromStopIndex,
    toStopIndex: fare.toStopIndex,
    amount: new Prisma.Decimal(fare.amount),
    currency: fare.currency,
    seatType: fare.seatType ?? null,
  }));
}

export async function createTripTemplate(
  input: CreateTripTemplateInput,
  adminId: string,
) {
  await validateTemplateReferences(
    input.vehicleId,
    input.routeId,
    input.stops,
  );

  return prisma.$transaction(async (tx) => {
    await ensureVehicleTemplateAvailability(tx, { ...input, endsOn: input.endsOn ?? null });
    return tx.tripTemplate.create({
      data: {
      name: input.name,
      description: input.description ?? null,
      vehicleId: input.vehicleId,
      routeId: input.routeId,
      recurrenceType: input.recurrenceType,
      weekdays: input.weekdays,
      startsOn: dateFromString(input.startsOn),
      endsOn: input.endsOn ? dateFromString(input.endsOn) : null,
      departureTime: input.departureTime,
      arrivalTime: input.arrivalTime,
      arrivalDayOffset: input.arrivalDayOffset,
      timeZone: input.timeZone,
      durationMinutes: input.durationMinutes,
      defaultCurrency: input.defaultCurrency,
      createdById: adminId,
      stops: {
        create: mapTemplateStops(input.stops),
      },
      fares: {
        create: mapTemplateFares(input.fares),
      },
      },
      include: {
        vehicle: true,
        route: true,
        stops: { orderBy: { stopIndex: "asc" } },
        fares: { orderBy: [{ fromStopIndex: "asc" }, { toStopIndex: "asc" }] },
      },
    });
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}

export async function listTripTemplates(query: {
  page: number;
  limit: number;
  search?: string;
  vehicleId?: string;
  routeId?: string;
  status?: TripTemplateStatus;
  recurrenceType?: RecurrenceType;
}) {
  const where: Prisma.TripTemplateWhereInput = {
    ...(query.vehicleId ? { vehicleId: query.vehicleId } : {}),
    ...(query.routeId ? { routeId: query.routeId } : {}),
    ...(query.status ? { status: query.status } : {}),
    ...(query.recurrenceType ? { recurrenceType: query.recurrenceType } : {}),
    ...(query.search
      ? {
          OR: [
            { name: { contains: query.search, mode: "insensitive" } },
            { vehicle: { name: { contains: query.search, mode: "insensitive" } } },
            { route: { name: { contains: query.search, mode: "insensitive" } } },
          ],
        }
      : {}),
  };

  const [items, total] = await prisma.$transaction([
    prisma.tripTemplate.findMany({
      where,
      skip: (query.page - 1) * query.limit,
      take: query.limit,
      orderBy: { createdAt: "desc" },
      include: {
        vehicle: { select: { id: true, name: true, registrationNumber: true } },
        route: { select: { id: true, name: true } },
        _count: { select: { trips: true } },
      },
    }),
    prisma.tripTemplate.count({ where }),
  ]);

  return {
    items,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    },
  };
}

export async function getTripTemplate(id: string) {
  const template = await prisma.tripTemplate.findUnique({
    where: { id },
    include: {
      vehicle: true,
      route: true,
      stops: { orderBy: { stopIndex: "asc" } },
      fares: { orderBy: [{ fromStopIndex: "asc" }, { toStopIndex: "asc" }] },
      _count: { select: { trips: true } },
    },
  });

  if (!template) {
    throw new AppError("TEMPLATE_NOT_FOUND", "Trip template not found", 404);
  }

  return template;
}

export async function updateTripTemplate(
  id: string,
  input: UpdateTripTemplateInput,
) {
  const existing = await getTripTemplate(id);

  const vehicleId = input.vehicleId ?? existing.vehicleId;
  const routeId = input.routeId ?? existing.routeId;

  const mergedStops = input.stops ?? existing.stops.map((stop) => ({
    routeStopId: stop.routeStopId,
    name: stop.name,
    latitude: stop.latitude,
    longitude: stop.longitude,
    pickupLocations: stop.pickupLocations ?? [],
    pickupSchedules: normalizePickupSchedules(stop.pickupSchedules),
    arrivalOffsetMinutes: stop.arrivalOffsetMinutes,
    departureOffsetMinutes: stop.departureOffsetMinutes,
  }));

  const mergedFares = input.fares ?? existing.fares.map((fare) => ({
    fromStopIndex: fare.fromStopIndex,
    toStopIndex: fare.toStopIndex,
    amount: Number(fare.amount),
    currency: fare.currency,
    seatType: fare.seatType,
  }));

  const departureTime = input.departureTime ?? existing.departureTime;
  const arrivalTime = input.arrivalTime ?? existing.arrivalTime;
  const arrivalDayOffset = input.arrivalDayOffset ?? existing.arrivalDayOffset;
  const durationMinutes = input.durationMinutes ?? existing.durationMinutes;
  const timeMinutes = (value: string) => {
    const parts = value.split(":");
    return Number(parts[0] ?? 0) * 60 + Number(parts[1] ?? 0);
  };
  if (arrivalDayOffset * 1440 + timeMinutes(arrivalTime) - timeMinutes(departureTime) !== durationMinutes) {
    throw new AppError("INVALID_TEMPLATE_ARRIVAL", "Arrival time and day must match the journey duration", 400);
  }

  for (const fare of mergedFares) {
    if (
      fare.fromStopIndex >= fare.toStopIndex ||
      fare.toStopIndex >= mergedStops.length
    ) {
      throw new AppError(
        "INVALID_TEMPLATE_FARE",
        "A fare references an invalid stop combination",
        400,
      );
    }
  }

  for (let fromStopIndex = 0; fromStopIndex < mergedStops.length - 1; fromStopIndex += 1) {
    for (let toStopIndex = fromStopIndex + 1; toStopIndex < mergedStops.length; toStopIndex += 1) {
      if (!mergedFares.some((fare) =>
        fare.fromStopIndex === fromStopIndex &&
        fare.toStopIndex === toStopIndex &&
        !fare.seatType,
      )) {
        throw new AppError(
          "MISSING_DEFAULT_FARE",
          `Add an all-seat default fare for stop pair ${fromStopIndex + 1} to ${toStopIndex + 1}`,
          400,
        );
      }
    }
  }

  await validateTemplateReferences(vehicleId, routeId, mergedStops);

  const availabilitySchedule: VehicleTemplateSchedule = {
    name: input.name ?? existing.name,
    vehicleId,
    recurrenceType: input.recurrenceType ?? existing.recurrenceType,
    weekdays: input.weekdays ?? existing.weekdays,
    startsOn: input.startsOn ? dateFromString(input.startsOn) : existing.startsOn,
    endsOn: input.endsOn !== undefined
      ? (input.endsOn ? dateFromString(input.endsOn) : null)
      : existing.endsOn,
    departureTime,
    arrivalTime,
    arrivalDayOffset,
    timeZone: input.timeZone ?? existing.timeZone,
  };

  return prisma.$transaction(async (tx) => {
    if (existing.status !== TripTemplateStatus.ARCHIVED) {
      await ensureVehicleTemplateAvailability(tx, availabilitySchedule, id);
    }
    const updatedTemplate = await tx.tripTemplate.update({
      where: { id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.vehicleId !== undefined ? { vehicleId: input.vehicleId } : {}),
        ...(input.routeId !== undefined ? { routeId: input.routeId } : {}),
        ...(input.recurrenceType !== undefined ? { recurrenceType: input.recurrenceType } : {}),
        ...(input.weekdays !== undefined ? { weekdays: input.weekdays } : {}),
        ...(input.startsOn !== undefined ? { startsOn: dateFromString(input.startsOn) } : {}),
        ...(input.endsOn !== undefined ? { endsOn: input.endsOn ? dateFromString(input.endsOn) : null } : {}),
        ...(input.departureTime !== undefined ? { departureTime: input.departureTime } : {}),
        ...(input.arrivalTime !== undefined ? { arrivalTime: input.arrivalTime } : {}),
        ...(input.arrivalDayOffset !== undefined ? { arrivalDayOffset: input.arrivalDayOffset } : {}),
        ...(input.timeZone !== undefined ? { timeZone: input.timeZone } : {}),
        ...(input.durationMinutes !== undefined ? { durationMinutes: input.durationMinutes } : {}),
        ...(input.defaultCurrency !== undefined ? { defaultCurrency: input.defaultCurrency } : {}),
        ...(input.stops !== undefined
          ? {
              stops: {
                deleteMany: {},
                create: mapTemplateStops(input.stops),
              },
            }
          : {}),
        ...(input.fares !== undefined
          ? {
              fares: {
                deleteMany: {},
                create: mapTemplateFares(input.fares),
              },
            }
          : {}),
      },
      include: {
        vehicle: true,
        route: true,
        stops: { orderBy: { stopIndex: "asc" } },
        fares: { orderBy: [{ fromStopIndex: "asc" }, { toStopIndex: "asc" }] },
      },
    });

    // Keep trips materialized from this template aligned with its current fare
    // rules. BookingSeat rows hold the charged fare snapshot, so existing
    // bookings and active checkouts retain their original amounts.
    if (input.fares !== undefined) {
      const derivedTrips = await tx.trip.findMany({
        where: { templateId: id },
        select: { id: true },
      });
      const tripFares = mapTemplateFares(input.fares);

      for (const trip of derivedTrips) {
        await tx.tripFare.deleteMany({ where: { tripId: trip.id } });
        if (tripFares.length > 0) {
          await tx.tripFare.createMany({
            data: tripFares.map((fare) => ({ ...fare, tripId: trip.id })),
          });
        }
      }
    }

    return updatedTemplate;
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}

export async function updateTripTemplateStatus(
  id: string,
  status: TripTemplateStatus,
) {
  const template = await getTripTemplate(id);

  return prisma.$transaction(async (tx) => {
    if (status === TripTemplateStatus.ACTIVE) {
      await ensureVehicleTemplateAvailability(tx, template, id);
    }

    return tx.tripTemplate.update({
      where: { id },
      data: { status },
    });
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}

export async function generateTripsFromTemplate(
  id: string,
  fromDate: string,
  toDate: string,
) {
  const template = await getTripTemplate(id);

  if (template.status !== TripTemplateStatus.ACTIVE) {
    throw new AppError(
      "TEMPLATE_NOT_ACTIVE",
      "Only active recurring services can be booked",
      400,
    );
  }

  if (toDate < fromDate) {
    throw new AppError("INVALID_DATE_RANGE", "Invalid date range", 400);
  }

  const range = dateRange(fromDate, toDate);

  if (range.length > 90) {
    throw new AppError(
      "DATE_RANGE_TOO_LARGE",
      "Recurring service dates can only be materialized within a 90-day window",
      400,
    );
  }

  const templateStart = dateString(template.startsOn);
  const templateEnd = template.endsOn
    ? dateString(template.endsOn)
    : null;

  const generated = [];
  const skipped: string[] = [];

  for (const date of range) {
    if (date < templateStart || (templateEnd && date > templateEnd)) {
      continue;
    }

    if (
      !isScheduledDate(
        date,
        template.recurrenceType,
        template.weekdays,
      )
    ) {
      continue;
    }

    const startsAt = localDateTimeToUtc(
      date,
      template.departureTime,
      template.timeZone,
    );

    const existing = await prisma.trip.findFirst({
      where: {
        templateId: id,
        startsAt,
      },
      select: { id: true, tripCode: true },
    });

    if (existing) {
      skipped.push(date);
      continue;
    }

    const arrivalDate = new Date(`${date}T00:00:00Z`);
    arrivalDate.setUTCDate(arrivalDate.getUTCDate() + template.arrivalDayOffset);
    const arrivalLocalDate = arrivalDate.toISOString().slice(0, 10);
    const endsAt = localDateTimeToUtc(
      arrivalLocalDate,
      template.arrivalTime,
      template.timeZone,
    );

    try {
      const trip = await createTrip(
        {
          vehicleId: template.vehicleId,
          routeId: template.routeId,
          startsAt,
          endsAt,
          timeZone: template.timeZone,
          status: TripStatus.SCHEDULED,
          currency: template.defaultCurrency,
          notes: `Generated from template: ${template.name}`,
          stops: template.stops.map((stop) => ({
            routeStopId: stop.routeStopId,
            name: stop.name,
            latitude: stop.latitude,
            longitude: stop.longitude,
            pickupLocations: stop.pickupLocations ?? [],
            pickupSchedules: normalizePickupSchedules(stop.pickupSchedules),
            arrivalOffsetMinutes: stop.arrivalOffsetMinutes,
            departureOffsetMinutes: stop.departureOffsetMinutes,
          })),
          fares: template.fares.map((fare) => ({
            fromStopIndex: fare.fromStopIndex,
            toStopIndex: fare.toStopIndex,
            amount: Number(fare.amount),
            currency: fare.currency,
            seatType: fare.seatType,
          })),
        },
        template.createdById ?? undefined,
        template.id,
      );

      generated.push(trip);
    } catch (error) {
      if (
        error instanceof AppError &&
        error.code === "VEHICLE_SCHEDULE_CONFLICT"
      ) {
        skipped.push(date);
        continue;
      }

      throw error;
    }
  }

  return {
    generated,
    generatedCount: generated.length,
    skippedDates: skipped,
    skippedCount: skipped.length,
  };
}
