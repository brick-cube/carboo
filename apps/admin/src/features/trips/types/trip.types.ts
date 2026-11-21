export type TripStatus =
    "DRAFT" | "SCHEDULED" | "BOARDING" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";

export interface TripStop {
    id?: string;
    stopIndex: number;
    name: string;
    address?: string | null;
    scheduledArrivalAt?: string | null;
    scheduledDepartureAt?: string | null;
    arrivalOffsetMinutes?: number | null;
    departureOffsetMinutes?: number | null;
    routeStopId?: string | null;
    latitude?: number | null;
    longitude?: number | null;
}

export interface TripFare {
    id?: string;
    fromStopIndex: number;
    toStopIndex: number;
    amount: string | number;
    currency: string;
    seatType?: string | null;
}

export interface Trip {
    id: string;
    code?: string;
    tripCode?: string;
    name?: string;
    status: TripStatus;
    vehicleId: string;
    routeId: string;
    templateId?: string | null;
    startsAt: string;
    endsAt: string;
    timeZone?: string;
    vehicle?: { id: string; name: string; registrationNumber?: string };
    route?: { id: string; name: string; stops?: TripStop[] };
    template?: { id: string; name: string } | null;
    stops?: TripStop[];
    fares?: TripFare[];
    _count?: { bookings?: number; seatSegments?: number };
    createdAt?: string;
    updatedAt?: string;
}

export interface TripListParams {
    page?: number;
    limit?: number;
    search?: string;
    status?: TripStatus | "ALL";
    from?: string;
    to?: string;
}

// Matches the dated-trip create contract: stop/fare data is sent as snapshots.
export interface CreateTripPayload {
    routeId: string;
    vehicleId: string;
    startsAt: string;
    endsAt: string;
    timeZone: string;
    status?: TripStatus;
    currency?: string;
    notes?: string | null;
    stops: Array<{
        routeStopId?: string | null;
        name: string;
        address?: string | null;
        latitude?: number | null;
        longitude?: number | null;
        arrivalOffsetMinutes: number;
        departureOffsetMinutes: number;
    }>;
    fares: Array<{
        fromStopIndex: number;
        toStopIndex: number;
        amount: number;
        currency: string;
        seatType?: string;
    }>;
}

export interface GenerateTripsPayload {
    fromDate: string;
    toDate: string;
}

export interface UpdateTripDetailsPayload {
    startsAt: string;
    endsAt: string;
    stops: Array<{
        routeStopId?: string | null;
        name: string;
        address?: string | null;
        latitude?: number | null;
        longitude?: number | null;
        arrivalOffsetMinutes: number;
        departureOffsetMinutes: number;
    }>;
    fares: Array<{
        fromStopIndex: number;
        toStopIndex: number;
        amount: number;
        currency: string;
        seatType?: string;
    }>;
}
