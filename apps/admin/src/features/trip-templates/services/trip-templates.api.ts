import api from "../../../lib/api";
import type {
    TemplateRoute,
    TemplateVehicle,
    TripTemplateListParams,
    TripTemplatePayload,
    TripTemplateRecord,
    TripTemplateStatus,
} from "../types/trip-template.types";

type Envelope<T> = { success?: boolean; data?: T; message?: string };
const unwrap = <T>(response: { data: Envelope<T> | T }): T =>
    ((response.data as Envelope<T>)?.data ?? response.data) as T;

export const tripTemplatesApi = {
    async list(params: TripTemplateListParams = {}) {
        const data = unwrap<any>(await api.get("/trip-templates", { params }));
        if (Array.isArray(data))
            return {
                items: data as TripTemplateRecord[],
                pagination: { page: 1, limit: data.length, total: data.length, totalPages: 1 },
            };
        return {
            items: (data.items ?? data.templates ?? []) as TripTemplateRecord[],
            pagination: data.pagination ?? {
                page: params.page ?? 1,
                limit: params.limit ?? 10,
                total: 0,
                totalPages: 1,
            },
        };
    },
    async get(id: string): Promise<TripTemplateRecord> {
        const data = unwrap<any>(await api.get(`/trip-templates/${id}`));
        return (data.template ?? data) as TripTemplateRecord;
    },
    async create(payload: TripTemplatePayload): Promise<TripTemplateRecord> {
        const data = unwrap<any>(await api.post("/trip-templates", payload));
        return (data.template ?? data) as TripTemplateRecord;
    },
    async update(id: string, payload: Partial<TripTemplatePayload>): Promise<TripTemplateRecord> {
        const data = unwrap<any>(await api.patch(`/trip-templates/${id}`, payload));
        return (data.template ?? data) as TripTemplateRecord;
    },
    async updateStatus(id: string, status: TripTemplateStatus): Promise<TripTemplateRecord> {
        const data = unwrap<any>(await api.patch(`/trip-templates/${id}/status`, { status }));
        return (data.template ?? data) as TripTemplateRecord;
    },
    async routes(): Promise<TemplateRoute[]> {
        const data = unwrap<any>(
            await api.get("/routes", { params: { page: 1, limit: 100, status: "ACTIVE" } }),
        );
        return (Array.isArray(data) ? data : (data.items ?? data.routes ?? [])) as TemplateRoute[];
    },
    async vehicles(): Promise<TemplateVehicle[]> {
        const data = unwrap<any>(
            await api.get("/vehicles", { params: { page: 1, limit: 100, status: "ACTIVE" } }),
        );
        return (
            Array.isArray(data) ? data : (data.items ?? data.vehicles ?? [])
        ) as TemplateVehicle[];
    },
};
