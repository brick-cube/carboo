
import { z } from "zod";

const recurrenceSchema = z.enum(["DAILY", "WEEKLY", "CUSTOM"]);

const seatTypeSchema = z.enum([
  "REGULAR",
  "PREMIUM",
  "SLEEPER",
  "RECLINER",
  "DRIVER",
  "STAFF",
]);

const pickupScheduleSchema = z.object({
  location: z.string().trim().min(2).max(250),
  arrivalOffsetMinutes: z.number().int().min(0),
  departureOffsetMinutes: z.number().int().min(0),
});

const templateStopSchema = z.object({
  routeStopId: z.string().uuid().optional().nullable(),
  name: z.string().trim().min(1).max(150),
  latitude: z.number().min(-90).max(90).optional().nullable(),
  longitude: z.number().min(-180).max(180).optional().nullable(),
  pickupLocations: z.array(z.string().trim().min(2).max(250)).max(20).default([]),
  pickupSchedules: z.array(pickupScheduleSchema).max(20).default([]),
  arrivalOffsetMinutes: z.number().int().min(0).optional().nullable(),
  departureOffsetMinutes: z.number().int().min(0).optional().nullable(),
});

const templateFareSchema = z.object({
  fromStopIndex: z.number().int().min(0),
  toStopIndex: z.number().int().min(1),
  amount: z.number().positive().max(999999999),
  currency: z.string().trim().length(3).default("CAD").transform((v) => v.toUpperCase()),
  seatType: seatTypeSchema.optional().nullable(),
});

const templateFields = {
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(1000).optional().nullable(),
  vehicleId: z.string().uuid(),
  routeId: z.string().uuid(),
  recurrenceType: recurrenceSchema.default("DAILY"),
  weekdays: z.array(z.number().int().min(0).max(6)).max(7).default([]),
  startsOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endsOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
  departureTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  arrivalTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  arrivalDayOffset: z.number().int().min(0).max(7),
  timeZone: z.string().trim().min(1).max(100).default("America/Toronto"),
  durationMinutes: z.number().int().min(1).max(10080),
  defaultCurrency: z.string().trim().length(3).default("CAD").transform((v) => v.toUpperCase()),
  stops: z.array(templateStopSchema).min(2).max(100),
  fares: z.array(templateFareSchema).min(1).max(500),
};


const validateTemplate = (
  data: Record<string, any>,
  ctx: z.RefinementCtx,
) => {
  if (
    data.startsOn &&
    data.endsOn &&
    data.endsOn < data.startsOn
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["endsOn"],
      message: "End date cannot be before start date",
    });
  }

  if (
    data.recurrenceType &&
    data.recurrenceType !== "DAILY" &&
    (!data.weekdays || data.weekdays.length === 0)
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["weekdays"],
      message: "Select at least one weekday for this recurrence",
    });
  }

  if (
    data.weekdays &&
    new Set(data.weekdays).size !== data.weekdays.length
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["weekdays"],
      message: "Weekdays cannot contain duplicates",
    });
  }

  if (data.timeZone) {
    try {
      new Intl.DateTimeFormat("en-US", {
        timeZone: data.timeZone,
      });
    } catch {
      ctx.addIssue({
        code: "custom",
        path: ["timeZone"],
        message: "Invalid IANA timezone",
      });
    }
  }

  if (
    data.departureTime && data.arrivalTime &&
    data.arrivalDayOffset !== undefined && data.durationMinutes !== undefined
  ) {
    const minutes = (time: string) => {
      const parts = time.split(":");
      return Number(parts[0] ?? 0) * 60 + Number(parts[1] ?? 0);
    };
    const calculatedDuration = data.arrivalDayOffset * 1440 + minutes(data.arrivalTime) - minutes(data.departureTime);
    if (calculatedDuration <= 0 || calculatedDuration !== data.durationMinutes) {
      ctx.addIssue({
        code: "custom",
        path: ["arrivalTime"],
        message: "Arrival time and day must match the journey duration",
      });
    }
  }

  if (data.stops && data.durationMinutes !== undefined) {
    let previousOffset = -1;

    data.stops.forEach((stop: z.infer<typeof templateStopSchema>, index: number) => {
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
        if (schedule.departureOffsetMinutes > data.durationMinutes) {
          ctx.addIssue({
            code: "custom",
            path: ["stops", index, "pickupSchedules", pickupIndex, "departureOffsetMinutes"],
            message: "Pickup location offset cannot exceed trip duration",
          });
        }
        previousPickupDeparture = schedule.departureOffsetMinutes;
      });

      const arrival =
        stop.arrivalOffsetMinutes ?? (index === 0 ? 0 : null);

      const departure = stop.departureOffsetMinutes ?? arrival;

      if (arrival !== null && arrival < previousOffset) {
        ctx.addIssue({
          code: "custom",
          path: ["stops", index, "arrivalOffsetMinutes"],
          message: "Stop offsets must be in ascending order",
        });
      }

      if (
        arrival !== null &&
        departure !== null &&
        departure < arrival
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["stops", index, "departureOffsetMinutes"],
          message: "Departure cannot be before arrival",
        });
      }

      if (
        departure !== null &&
        departure > data.durationMinutes
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["stops", index, "departureOffsetMinutes"],
          message: "Stop offset cannot exceed trip duration",
        });
      }

      previousOffset = departure ?? arrival ?? previousOffset;
    });
  }

  if (data.stops && data.fares) {
    data.fares.forEach(
      (fare: z.infer<typeof templateFareSchema>, index: number) => {
        if (
          fare.fromStopIndex >= fare.toStopIndex ||
          fare.toStopIndex >= data.stops.length
        ) {
          ctx.addIssue({
            code: "custom",
            path: ["fares", index],
            message: "Fare must reference a valid forward journey",
          });
        }
      },
    );

    const keys = data.fares.map(
      (fare: z.infer<typeof templateFareSchema>) =>
        `${fare.fromStopIndex}-${fare.toStopIndex}-${fare.seatType ?? "ALL"}`,
    );

    if (new Set(keys).size !== keys.length) {
      ctx.addIssue({
        code: "custom",
        path: ["fares"],
        message: "Duplicate fare combinations are not allowed",
      });
    }

    for (let fromStopIndex = 0; fromStopIndex < data.stops.length - 1; fromStopIndex += 1) {
      for (let toStopIndex = fromStopIndex + 1; toStopIndex < data.stops.length; toStopIndex += 1) {
        if (!data.fares.some((fare: z.infer<typeof templateFareSchema>) =>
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
  }
};

export const createTripTemplateSchema = z
  .object(templateFields)
  .superRefine(validateTemplate);

export const updateTripTemplateSchema = z
  .object({
    name: templateFields.name.optional(),
    description: templateFields.description,
    vehicleId: templateFields.vehicleId.optional(),
    routeId: templateFields.routeId.optional(),
    recurrenceType: recurrenceSchema.optional(),
    weekdays: templateFields.weekdays.optional(),
    startsOn: templateFields.startsOn.optional(),
    endsOn: templateFields.endsOn,
    departureTime: templateFields.departureTime.optional(),
    arrivalTime: templateFields.arrivalTime.optional(),
    arrivalDayOffset: templateFields.arrivalDayOffset.optional(),
    timeZone: templateFields.timeZone.optional(),
    durationMinutes: templateFields.durationMinutes.optional(),
    defaultCurrency: templateFields.defaultCurrency.optional(),
    stops: templateFields.stops.optional(),
    fares: templateFields.fares.optional(),
  })
  .superRefine((data, ctx) => {
    if (Object.keys(data).length === 0) {
      ctx.addIssue({
        code: "custom",
        message: "At least one field must be provided",
      });
    }

    validateTemplate(data, ctx);
  });

export const templateIdSchema = z.object({
  id: z.string().uuid(),
});

export const templateStatusSchema = z.object({
  status: z.enum(["ACTIVE", "PAUSED", "ARCHIVED"]),
});

export const templateListSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(100).optional(),
  vehicleId: z.string().uuid().optional(),
  routeId: z.string().uuid().optional(),
  status: z.enum(["ACTIVE", "PAUSED", "ARCHIVED"]).optional(),
  recurrenceType: recurrenceSchema.optional(),
});

export type CreateTripTemplateInput = z.infer<
  typeof createTripTemplateSchema
>;

export type UpdateTripTemplateInput = z.infer<
  typeof updateTripTemplateSchema
>;
