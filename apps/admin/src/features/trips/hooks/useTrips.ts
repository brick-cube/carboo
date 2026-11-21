import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
    createTrip,
    generateTrips,
    getTrip,
    getTripTemplates,
    getTrips,
    updateTripDetails,
    updateTripStatus,
} from "../services/trips.api";
import type {
    CreateTripPayload,
    GenerateTripsPayload,
    TripListParams,
    TripStatus,
    UpdateTripDetailsPayload,
} from "../types/trip.types";

export const tripKeys = {
    all: ["trips"] as const,
    lists: () => [...tripKeys.all, "list"] as const,
    list: (params: TripListParams) => [...tripKeys.lists(), params] as const,
    detail: (id: string) => [...tripKeys.all, "detail", id] as const,
    templates: ["trip-templates", "active"] as const,
};

export function useTrips(params: TripListParams) {
    return useQuery({ queryKey: tripKeys.list(params), queryFn: () => getTrips(params) });
}
export function useTrip(id: string) {
    return useQuery({
        queryKey: tripKeys.detail(id),
        queryFn: () => getTrip(id),
        enabled: Boolean(id),
    });
}
export function useTripTemplatesForGeneration() {
    return useQuery({ queryKey: tripKeys.templates, queryFn: getTripTemplates });
}
export function useCreateTrip() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (payload: CreateTripPayload) => createTrip(payload),
        onSuccess: () => qc.invalidateQueries({ queryKey: tripKeys.all }),
    });
}
export function useChangeTripStatus() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({ id, status }: { id: string; status: TripStatus }) =>
            updateTripStatus(id, status),
        onSuccess: (_data, vars) => {
            qc.invalidateQueries({ queryKey: tripKeys.all });
            qc.invalidateQueries({ queryKey: tripKeys.detail(vars.id) });
        },
    });
}
export function useUpdateTripDetails() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({ id, payload }: { id: string; payload: UpdateTripDetailsPayload }) =>
            updateTripDetails(id, payload),
        onSuccess: (_data, vars) => {
            qc.invalidateQueries({ queryKey: tripKeys.all });
            qc.invalidateQueries({ queryKey: tripKeys.detail(vars.id) });
        },
    });
}
export function useGenerateTrips() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({
            templateId,
            payload,
        }: {
            templateId: string;
            payload: GenerateTripsPayload;
        }) => generateTrips(templateId, payload),
        onSuccess: () => qc.invalidateQueries({ queryKey: tripKeys.all }),
    });
}
