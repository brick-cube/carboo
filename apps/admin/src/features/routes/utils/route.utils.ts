import type { RouteStatus, RouteStopInput } from "../types/route.types";

export function formatRouteStatus(status: RouteStatus) {
    return status === "ACTIVE" ? "Active" : "Inactive";
}
export function normalizeStop(stop: RouteStopInput): RouteStopInput {
    const lat = stop.latitude;
    const lng = stop.longitude;
    return {
        name: stop.name.trim(),
        ...(lat !== undefined && lat !== null && Number.isFinite(Number(lat))
            ? { latitude: Number(lat) }
            : {}),
        ...(lng !== undefined && lng !== null && Number.isFinite(Number(lng))
            ? { longitude: Number(lng) }
            : {}),
        ...(stop.description?.trim() ? { description: stop.description.trim() } : {}),
        pickupLocations: (stop.pickupLocations ?? []).map((location) => location.trim()).filter(Boolean),
    };
}
