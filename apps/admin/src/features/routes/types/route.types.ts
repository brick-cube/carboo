export type RouteStatus = "ACTIVE" | "INACTIVE";

export interface RouteStopInput {
    name: string;
    latitude?: number | null;
    longitude?: number | null;
    description?: string;
    pickupLocations: string[];
}

export interface RouteStop extends RouteStopInput {
    id: string;
    stopIndex: number;
}

export interface RouteRecord {
    id: string;
    name: string;
    description: string | null;
    status: RouteStatus;
    stops: RouteStop[];
    _count?: { trips?: number; templates?: number };
    createdAt?: string;
    updatedAt?: string;
}

export interface RoutePayload {
    name: string;
    description?: string;
    status?: RouteStatus;
    stops: RouteStopInput[];
}

export interface RouteListParams {
    page?: number;
    limit?: number;
    search?: string;
    status?: RouteStatus | "";
}

export interface Pagination {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}
