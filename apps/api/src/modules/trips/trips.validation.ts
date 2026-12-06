
import { z } from "zod";

const seatTypeSchema = z.enum([
  "REGULAR",
  "PREMIUM",
  "SLEEPER",
  "RECLINER",
  "DRIVER",
  "STAFF",
]);

const tripStatusSchema = z.enum([
  "DRAFT",
  "SCHEDULED",
  "BOARDING",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
]);

const pickupScheduleSchema = z.object({
  location: z.string().trim().min(2).max(250),
  arrivalOffsetMinutes: z.number().int().min(0),
  departureOffsetMinutes: z.number().int().min(0),
});

const stopSchema = z.object({
  routeStopId: z.string().uuid().optional().nullable(),
  name: z.string().trim().min(1).max(150),
  latitude: z.number().min(-90).max(90).optional().nullable(),
  longitude: z.number().min(-180).max(180).optional().nullable(),
  pickupLocations: z.array(z.string().trim().min(2).max(250)).max(20).default([]),
  pickupSchedules: z.array(pickupScheduleSchema).max(20).default([]),
  arrivalOffsetMinutes: z.number().int().min(0).optional().nullable(),
  departureOffsetMinutes: z.number().int().min(0).optional().nullable(),
});

const fareSchema = z.object({
  fromStopIndex: z.number().int().min(0),
  toStopIndex: z.number().int().min(1),
  amount: z.number().positive().max(999999999),
  currency: z.string().trim().length(3).default("CAD").transform((v) => v.toUpperCase()),
  seatType: seatTypeSchema.optional().nullable(),
});

export const createTripSchema = z.object({
  vehicleId: z.string().uuid(),
  routeId: z.string().uuid(),
  startsAt: z.coerce.date(),
  endsAt: z.coerce.date(),
  timeZone: z.string().trim().min(1).max(100).default("America/Toronto").refine((value) => {
    try { new Intl.DateTimeFormat("en-CA", { timeZone: value }); return true; } catch { return false; }
  }, "Invalid IANA timezone"),
  status: tripStatusSchema.default("DRAFT"),
  currency: z.string().trim().length(3).default("CAD").transform((v) => v.toUpperCase()),
  notes: z.string().trim().max(2000).optional().nullable(),
  stops: z.array(stopSchema).min(2).max(100),
  fares: z.array(fareSchema).min(1).max(500),
}).superRefine((data, ctx) => {
  if (data.endsAt <= data.startsAt) {
    ctx.addIssue({
      code: "custom",
      path: ["endsAt"],
      message: "Trip end time must be after its start time",
    });
  }

  data.fares.forEach((fare, index) => {
    if (
      fare.fromStopIndex >= fare.toStopIndex ||
      fare.toStopIndex >= data.stops.length
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["fares", index],
        message: "Fare must reference a valid forward journey between stops",
      });
    }
  });

  const fareKeys = data.fares.map(
    (fare) =>
      `${fare.fromStopIndex}-${fare.toStopIndex}-${fare.seatType ?? "ALL"}`,
  );

  if (new Set(fareKeys).size !== fareKeys.length) {
    ctx.addIssue({
      code: "custom",
      path: ["fares"],
      message: "Duplicate fare combinations are not allowed",
    });
  }

  for (let fromStopIndex = 0; fromStopIndex < data.stops.length - 1; fromStopIndex += 1) {
    for (let toStopIndex = fromStopIndex + 1; toStopIndex < data.stops.length; toStopIndex += 1) {
      if (!data.fares.some((fare) =>
        fare.fromStopIndex === fromStopIndex &&
        fare.toStopIndex === toStopIndex &&
        !fare.seatType,
      )) {
        ctx.addIssue({
          code: "custom",
          path: ["fares"],
          message: `Add an all-seat default fare from stop ${fromStopIndex + 1} to stop ${toStopIndex + 1}`,
        });
      }
    }
  }

  data.stops.forEach((stop, index) => {
    if (stop.pickupLocations.length !== stop.pickupSchedules.length) {
      ctx.addIssue({
        code: "custom",
        path: ["stops", index, "pickupSchedules"],
        message: "Set arrival and departure offsets for every pickup location",
      });
    }
    let previousPickupDeparture = -1;
    stop.pickupSchedules.forEach((schedule, pickupIndex) => {
      if (index === 0 && pickupIndex === 0 && schedule.arrivalOffsetMinutes !== 0) {
        ctx.addIssue({
          code: "custom",
          path: ["stops", index, "pickupSchedules", pickupIndex, "arrivalOffsetMinutes"],
          message: "The first pickup location arrival offset must be zero",
        });
      }
      if (schedule.location !== stop.pickupLocations[pickupIndex]) {
        ctx.addIssue({
          code: "custom",
          path: ["stops", index, "pickupSchedules", pickupIndex, "location"],
          message: "Pickup schedule must match the route pickup location order",
        });
      }
      if (schedule.arrivalOffsetMinutes < previousPickupDeparture) {
        ctx.addIssue({
          code: "custom",
          path: ["stops", index, "pickupSchedules", pickupIndex, "arrivalOffsetMinutes"],
          message: "Pickup location offsets must be in ascending order",
        });
      }
      if (schedule.departureOffsetMinutes < schedule.arrivalOffsetMinutes) {
        ctx.addIssue({
          code: "custom",
          path: ["stops", index, "pickupSchedules", pickupIndex, "departureOffsetMinutes"],
          message: "Pickup departure cannot be before its arrival",
        });
      }
      const durationMinutes = (data.endsAt.getTime() - data.startsAt.getTime()) / 60_000;
      if (schedule.departureOffsetMinutes > durationMinutes) {
        ctx.addIssue({
          code: "custom",
          path: ["stops", index, "pickupSchedules", pickupIndex, "departureOffsetMinutes"],
          message: "Pickup location offset cannot exceed trip duration",
        });
      }
      previousPickupDeparture = schedule.departureOffsetMinutes;
    });

    if (
      stop.arrivalOffsetMinutes != null &&
      stop.departureOffsetMinutes != null &&
      stop.departureOffsetMinutes < stop.arrivalOffsetMinutes
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["stops", index, "departureOffsetMinutes"],
        message: "Departure offset cannot be earlier than arrival offset",
      });
    }

    if (index === 0 && stop.arrivalOffsetMinutes != null && stop.arrivalOffsetMinutes !== 0) {
      ctx.addIssue({
        code: "custom",
        path: ["stops", index, "arrivalOffsetMinutes"],
        message: "The first stop arrival offset must be zero",
      });
    }
  });
});

export const updateTripStatusSchema = z.object({
  status: tripStatusSchema,
});

export const updateTripDetailsSchema = z.object({
  startsAt: z.coerce.date(),
  endsAt: z.coerce.date(),
  stops: z.array(stopSchema).min(2).max(100),
  fares: z.array(fareSchema).min(1).max(500),
}).superRefine((data, ctx) => {
  if (data.endsAt <= data.startsAt) {
    ctx.addIssue({ code: "custom", path: ["endsAt"], message: "Trip end time must be after its start time" });
  }
  data.fares.forEach((fare, index) => {
    if (fare.fromStopIndex >= fare.toStopIndex || fare.toStopIndex >= data.stops.length) {
      ctx.addIssue({ code: "custom", path: ["fares", index], message: "Fare must reference a valid forward journey between stops" });
    }
  });

  const fareKeys = data.fares.map((fare) => `${fare.fromStopIndex}-${fare.toStopIndex}-${fare.seatType ?? "ALL"}`);
  if (new Set(fareKeys).size !== fareKeys.length) {
    ctx.addIssue({ code: "custom", path: ["fares"], message: "Duplicate fare combinations are not allowed" });
  }

  for (let fromStopIndex = 0; fromStopIndex < data.stops.length - 1; fromStopIndex += 1) {
    for (let toStopIndex = fromStopIndex + 1; toStopIndex < data.stops.length; toStopIndex += 1) {
      if (!data.fares.some((fare) =>
        fare.fromStopIndex === fromStopIndex &&
        fare.toStopIndex === toStopIndex &&
        !fare.seatType,
      )) {
        ctx.addIssue({
          code: "custom",
          path: ["fares"],
          message: `Add an all-seat default fare from stop ${fromStopIndex + 1} to stop ${toStopIndex + 1}`,
        });
      }
    }
  }

  data.stops.forEach((stop, index) => {
    if (stop.pickupLocations.length !== stop.pickupSchedules.length) {
      ctx.addIssue({
        code: "custom",
        path: ["stops", index, "pickupSchedules"],
        message: "Set arrival and departure offsets for every pickup location",
      });
    }
    let previousPickupDeparture = -1;
    stop.pickupSchedules.forEach((schedule, pickupIndex) => {
      if (index === 0 && pickupIndex === 0 && schedule.arrivalOffsetMinutes !== 0) {
        ctx.addIssue({
          code: "custom",
          path: ["stops", index, "pickupSchedules", pickupIndex, "arrivalOffsetMinutes"],
          message: "The first pickup location arrival offset must be zero",
        });
      }
      if (schedule.location !== stop.pickupLocations[pickupIndex]) {
        ctx.addIssue({
          code: "custom",
          path: ["stops", index, "pickupSchedules", pickupIndex, "location"],
          message: "Pickup schedule must match the route pickup location order",
        });
      }
      if (schedule.arrivalOffsetMinutes < previousPickupDeparture) {
        ctx.addIssue({
          code: "custom",
          path: ["stops", index, "pickupSchedules", pickupIndex, "arrivalOffsetMinutes"],
          message: "Pickup location offsets must be in ascending order",
        });
      }
      if (schedule.departureOffsetMinutes < schedule.arrivalOffsetMinutes) {
        ctx.addIssue({
          code: "custom",
          path: ["stops", index, "pickupSchedules", pickupIndex, "departureOffsetMinutes"],
          message: "Pickup departure cannot be before its arrival",
        });
      }
      previousPickupDeparture = schedule.departureOffsetMinutes;
    });

    if (stop.arrivalOffsetMinutes != null && stop.departureOffsetMinutes != null && stop.departureOffsetMinutes < stop.arrivalOffsetMinutes) {
      ctx.addIssue({ code: "custom", path: ["stops", index, "departureOffsetMinutes"], message: "Departure offset cannot be earlier than arrival offset" });
    }
    if (index === 0 && stop.arrivalOffsetMinutes != null && stop.arrivalOffsetMinutes !== 0) {
      ctx.addIssue({ code: "custom", path: ["stops", index, "arrivalOffsetMinutes"], message: "The first stop arrival offset must be zero" });
    }
  });
});

export const tripIdSchema = z.object({
  id: z.string().uuid(),
});

export const tripListSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(100).optional(),
  vehicleId: z.string().uuid().optional(),
  routeId: z.string().uuid().optional(),
  status: tripStatusSchema.optional(),
  startsFrom: z.coerce.date().optional(),
  startsTo: z.coerce.date().optional(),
});

export type CreateTripInput = z.infer<typeof createTripSchema>;
export type UpdateTripDetailsInput = z.infer<typeof updateTripDetailsSchema>;
