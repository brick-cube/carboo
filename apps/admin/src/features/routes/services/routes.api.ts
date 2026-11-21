import api from "../../../lib/api";
import type { RouteListParams, RoutePayload, RouteRecord, RouteStatus } from "../types/route.types";

type ApiEnvelope<T> = { success?: boolean; data?: T; message?: string };
const unwrap = <T>(response: { data: ApiEnvelope<T> | T }): T =>
    ((response.data as ApiEnvelope<T>)?.data ?? response.data) as T;

export const routesApi = {
    async list(params: RouteListParams = {}) {
        const response = await api.get("/routes", { params });
        const data = unwrap<any>(response);
        if (Array.isArray(data))
            return {
                items: data as RouteRecord[],
                pagination: { page: 1, limit: data.length, total: data.length, totalPages: 1 },
            };
        return {
            items: (data.items ?? data.routes ?? []) as RouteRecord[],
            pagination: data.pagination ?? {
                page: params.page ?? 1,
                limit: params.limit ?? 10,
                total: 0,
                totalPages: 1,
            },
        };
    },
    async get(id: string): Promise<RouteRecord> {
        const data = unwrap<any>(await api.get(`/routes/${id}`));
        return (data.route ?? data) as RouteRecord;
    },
    async create(payload: RoutePayload): Promise<RouteRecord> {
        const data = unwrap<any>(await api.post("/routes", payload));
        return (data.route ?? data) as RouteRecord;
    },
    async update(id: string, payload: Partial<RoutePayload>): Promise<RouteRecord> {
        const data = unwrap<any>(await api.patch(`/routes/${id}`, payload));
        return (data.route ?? data) as RouteRecord;
    },
    async updateStatus(id: string, status: RouteStatus): Promise<RouteRecord> {
        const data = unwrap<any>(await api.patch(`/routes/${id}/status`, { status }));
        return (data.route ?? data) as RouteRecord;
    },
};
