import type { Trip } from "./trip-detail.types";

export function getStopTime(
    trip: Trip,
    stopIndex: number,
    direction: "arrival" | "departure",
): Date | null {
    const stop = trip.stops[stopIndex];
    if (!stop) return null;

    const base = trip.startsAt ? new Date(trip.startsAt) : null;
    const firstPickup = stop.pickupSchedules?.[0];
    const pickupOffset = direction === "arrival"
        ? firstPickup?.arrivalOffsetMinutes
        : firstPickup?.departureOffsetMinutes;
    const stopOffset = direction === "arrival"
        ? stop.arrivalOffsetMinutes
        : stop.departureOffsetMinutes;
    const offset = typeof pickupOffset === "number" ? pickupOffset : stopOffset;

    if (base && typeof offset === "number" && Number.isFinite(offset)) {
        return new Date(base.getTime() + offset * 60_000);
    }

    const scheduled = direction === "arrival" ? stop.scheduledArrivalAt : stop.scheduledDepartureAt;
    if (scheduled) return new Date(scheduled);

    const fallback = direction === "arrival" ? trip.endsAt : trip.startsAt;
    return fallback ? new Date(fallback) : null;
}

export function getTripSegmentTimes(trip: Trip, fromIndex: number, toIndex: number) {
    return {
        startsAt: getStopTime(trip, fromIndex, "departure"),
        endsAt: getStopTime(trip, toIndex, "arrival"),
    };
}
