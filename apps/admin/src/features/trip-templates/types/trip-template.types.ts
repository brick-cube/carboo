export type RecurrenceType = "DAILY" | "WEEKLY" | "CUSTOM";
export type TripTemplateStatus = "ACTIVE" | "PAUSED" | "ARCHIVED";
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;
export type TemplateSeatType = "REGULAR" | "PREMIUM" | "SLEEPER" | "RECLINER";

export interface PickupScheduleInput {
    location: string;
    arrivalOffsetMinutes: number;
    departureOffsetMinutes: number;
}

export interface TemplateStopInput {
    routeStopId: string;
    name?: string;
    latitude?: number | null;
    longitude?: number | null;
    pickupLocations: string[];
    pickupSchedules: PickupScheduleInput[];
    arrivalOffsetMinutes: number;
    departureOffsetMinutes: number;
}

export interface TemplateFareInput {
    fromStopIndex: number;
    toStopIndex: number;
    amount: number;
    currency: string;
    seatType?: TemplateSeatType;
}

export interface TripTemplatePayload {
    name: string;
    description?: string;
    routeId: string;
    vehicleId: string;
    recurrenceType: RecurrenceType;
    weekdays: Weekday[];
    startsOn: string;
    endsOn?: string;
    departureTime: string;
    arrivalTime: string;
    arrivalDayOffset: number;
    timeZone: string;
    durationMinutes: number;
    stops: TemplateStopInput[];
    fares: TemplateFareInput[];
}

export interface TemplateRouteStop {
    id: string;
    stopIndex: number;
    name: string;
    latitude?: number | null;
    longitude?: number | null;
    description?: string | null;
    pickupLocations: string[];
}

export interface TemplateRoute {
    id: string;
    name: string;
    status: "ACTIVE" | "INACTIVE";
    stops: TemplateRouteStop[];
}

export interface TemplateVehicle {
    id: string;
    name: string;
    registrationNumber: string;
    status: "ACTIVE" | "INACTIVE" | "MAINTENANCE";
    totalSeats: number;
    vehicleType?: string;
}

export interface TripTemplateRecord {
    id: string;
    name: string;
    description?: string | null;
    routeId: string;
    vehicleId: string;
    route?: TemplateRoute;
    vehicle?: TemplateVehicle;
    recurrenceType: RecurrenceType;
    weekdays: number[];
    startsOn: string;
    endsOn?: string | null;
    departureTime: string;
    arrivalTime: string;
    arrivalDayOffset: number;
    timeZone: string;
    durationMinutes: number;
    status: TripTemplateStatus;
    stops: Array<
        TemplateStopInput & { id?: string; stopIndex?: number; routeStop?: TemplateRouteStop }
    >;
    fares: Array<TemplateFareInput & { id?: string }>;
    createdAt?: string;
    updatedAt?: string;
}

export interface TripTemplateListParams {
    page?: number;
    limit?: number;
    search?: string;
    status?: TripTemplateStatus | "";
    recurrenceType?: RecurrenceType | "";
}

export interface TemplatePagination {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}
