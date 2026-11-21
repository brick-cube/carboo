import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { routesApi } from "../services/routes.api";
import type { RouteListParams, RoutePayload, RouteStatus } from "../types/route.types";

export const routeKeys = {
    all: ["routes"] as const,
    lists: () => [...routeKeys.all, "list"] as const,
    list: (params: RouteListParams) => [...routeKeys.lists(), params] as const,
    details: () => [...routeKeys.all, "detail"] as const,
    detail: (id: string) => [...routeKeys.details(), id] as const,
};

export function useRoutes(params: RouteListParams = {}) {
    return useQuery({ queryKey: routeKeys.list(params), queryFn: () => routesApi.list(params) });
}
export function useRoute(id: string) {
    return useQuery({
        queryKey: routeKeys.detail(id),
        queryFn: () => routesApi.get(id),
        enabled: Boolean(id),
    });
}
export function useCreateRoute() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (payload: RoutePayload) => routesApi.create(payload),
        onSuccess: () => qc.invalidateQueries({ queryKey: routeKeys.all }),
    });
}
export function useUpdateRoute() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({ id, payload }: { id: string; payload: Partial<RoutePayload> }) =>
            routesApi.update(id, payload),
        onSuccess: (_d, vars) => {
            qc.invalidateQueries({ queryKey: routeKeys.all });
            qc.invalidateQueries({ queryKey: routeKeys.detail(vars.id) });
        },
    });
}
export function useUpdateRouteStatus() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({ id, status }: { id: string; status: RouteStatus }) =>
            routesApi.updateStatus(id, status),
        onSuccess: (_d, vars) => {
            qc.invalidateQueries({ queryKey: routeKeys.all });
            qc.invalidateQueries({ queryKey: routeKeys.detail(vars.id) });
        },
    });
}
