import api from "../../../lib/api";
import type {
    CreateTripPayload,
    GenerateTripsPayload,
    Trip,
    TripListParams,
    TripStatus,
    UpdateTripDetailsPayload,
} from "../types/trip.types";

function unwrap<T>(value: any): T {
    return value?.data?.data ?? value?.data ?? value;
}

export async function getTrips(params: TripListParams = {}) {
    const { data } = await api.get("/trips", { params });
    const result = unwrap<any>(data);
    const items = Array.isArray(result)
        ? result
        : (result?.items ?? result?.trips ?? result?.results ?? []);
    return {
        items: items as Trip[],
        pagination: result?.pagination ?? {
            page: params.page ?? 1,
            limit: params.limit ?? 20,
            total: items.length,
            totalPages: 1,
        },
    };
}

export async function getTrip(id: string): Promise<Trip> {
    const { data } = await api.get(`/trips/${id}`);
    const result = unwrap<any>(data);
    return (result?.trip ?? result) as Trip;
}

export async function createTrip(payload: CreateTripPayload) {
    const { data } = await api.post("/trips", payload);
    return unwrap<Trip>(data);
}

export async function updateTripStatus(id: string, status: TripStatus) {
    const { data } = await api.patch(`/trips/${id}/status`, { status });
    return unwrap<Trip>(data);
}

export async function updateTripDetails(
    id: string,
    payload: UpdateTripDetailsPayload,
): Promise<Trip> {
    const { data } = await api.patch(`/trips/${id}`, payload);
    return unwrap<Trip>(data);
}

export async function generateTrips(templateId: string, payload: GenerateTripsPayload) {
    const { data } = await api.post(`/trip-templates/${templateId}/generate`, payload);
    return unwrap<any>(data);
}

export async function getTripTemplates() {
    const { data } = await api.get("/trip-templates", {
        params: { page: 1, limit: 100, status: "ACTIVE" },
    });
    const result = unwrap<any>(data);
    return (Array.isArray(result) ? result : (result?.items ?? result?.templates ?? [])) as Array<{
        id: string;
        name: string;
        route?: { name: string };
        vehicle?: { name: string };
    }>;
}

export async function getRoutes() {
    const { data } = await api.get("/routes", {
        params: { page: 1, limit: 100, status: "ACTIVE" },
    });
    const result = unwrap<any>(data);
    return (Array.isArray(result) ? result : (result?.items ?? result?.routes ?? [])) as Array<{
        id: string;
        name: string;
        stops?: Array<{
            id: string;
            stopIndex: number;
            name: string;
            address?: string | null;
            latitude?: number | null;
            longitude?: number | null;
        }>;
    }>;
}

export async function getRoute(id: string) {
    const { data } = await api.get(`/routes/${id}`);
    const result = unwrap<any>(data);
    return (result?.route ?? result) as {
        id: string;
        name: string;
        stops?: Array<{
            id: string;
            stopIndex: number;
            name: string;
            address?: string | null;
            latitude?: number | null;
            longitude?: number | null;
        }>;
    };
}

export async function getVehicles() {
    const { data } = await api.get("/vehicles", {
        params: { page: 1, limit: 100, status: "ACTIVE" },
    });
    const result = unwrap<any>(data);
    return (Array.isArray(result) ? result : (result?.items ?? result?.vehicles ?? [])) as Array<{
        id: string;
        name: string;
        registrationNumber?: string;
    }>;
}
