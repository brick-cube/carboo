import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { tripTemplatesApi } from "../services/trip-templates.api";
import type {
    TripTemplateListParams,
    TripTemplatePayload,
    TripTemplateStatus,
} from "../types/trip-template.types";

export const templateKeys = {
    all: ["trip-templates"] as const,
    lists: () => [...templateKeys.all, "list"] as const,
    list: (params: TripTemplateListParams) => [...templateKeys.lists(), params] as const,
    details: () => [...templateKeys.all, "detail"] as const,
    detail: (id: string) => [...templateKeys.details(), id] as const,
    routes: ["trip-template-routes"] as const,
    vehicles: ["trip-template-vehicles"] as const,
};

export function useTripTemplates(params: TripTemplateListParams = {}) {
    return useQuery({
        queryKey: templateKeys.list(params),
        queryFn: () => tripTemplatesApi.list(params),
    });
}
export function useTripTemplate(id: string) {
    return useQuery({
        queryKey: templateKeys.detail(id),
        queryFn: () => tripTemplatesApi.get(id),
        enabled: Boolean(id),
    });
}
export function useTemplateRoutes() {
    return useQuery({ queryKey: templateKeys.routes, queryFn: tripTemplatesApi.routes });
}
export function useTemplateVehicles() {
    return useQuery({ queryKey: templateKeys.vehicles, queryFn: tripTemplatesApi.vehicles });
}
export function useCreateTripTemplate() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: tripTemplatesApi.create,
        onSuccess: () => qc.invalidateQueries({ queryKey: templateKeys.all }),
    });
}
export function useUpdateTripTemplate() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({ id, payload }: { id: string; payload: Partial<TripTemplatePayload> }) =>
            tripTemplatesApi.update(id, payload),
        onSuccess: (_data, vars) => {
            qc.invalidateQueries({ queryKey: templateKeys.all });
            qc.invalidateQueries({ queryKey: templateKeys.detail(vars.id) });
        },
    });
}
export function useUpdateTripTemplateStatus() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({ id, status }: { id: string; status: TripTemplateStatus }) =>
            tripTemplatesApi.updateStatus(id, status),
        onSuccess: (_data, vars) => {
            qc.invalidateQueries({ queryKey: templateKeys.all });
            qc.invalidateQueries({ queryKey: templateKeys.detail(vars.id) });
        },
    });
}
