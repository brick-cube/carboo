import api from "./api";

export type PageQuery = {
    page: number;
    limit: number;
    search?: string;
    from?: string;
    to?: string;
};
export type PageResult<T> = {
    items: T[];
    pagination: { page: number; limit: number; total: number; totalPages: number };
};

async function getPage<T>(url: string, params: Record<string, unknown>): Promise<PageResult<T>> {
    const { data } = await api.get(url, { params });
    return {
        items: data.data ?? [],
        pagination: data.pagination ?? { page: 1, limit: 20, total: 0, totalPages: 1 },
    };
}

export type AdminBooking = {
    id: string;
    bookingCode: string;
    customerName: string;
    customerEmail: string;
    customerPhone?: string | null;
    userId?: string | null;
    status: string;
    totalAmount: number | string;
    currency: string;
    createdAt: string;
    boardingStopName: string;
    droppingStopName: string;
    boardingLocation?: string | null;
    droppingLocation?: string | null;
    subtotal?: number | string;
    discount?: number | string;
    tax?: number | string;
    baggageWeightKg?: number | string;
    baggagePricePerPassenger?: number | string;
    baggageTotal?: number | string;
    expiresAt?: string | null;
    confirmedAt?: string | null;
    cancelledAt?: string | null;
    trip: {
        tripCode: string;
        startsAt: string;
        endsAt: string;
        timeZone: string;
        status: string;
        currency: string;
        route?: { name: string } | null;
        vehicle?: { name: string } | null;
    };
    seats: Array<{ seatNumber: string; seatType: string; unitPrice: number | string; lineTotal: number | string }>;
    payments: Array<{
        status: string;
        provider: string;
        amount: number | string;
        currency: string;
        paidAt?: string | null;
        createdAt: string;
        stripeCheckoutSessionId?: string | null;
        stripePaymentIntentId?: string | null;
        failureMessage?: string | null;
    }>;
    cancellation?: { status: string; reason?: string | null; requestedAt?: string; processedAt?: string | null } | null;
};

export type AdminPayment = {
    id: string;
    status: string;
    provider: string;
    amount: number | string;
    currency: string;
    createdAt: string;
    paidAt?: string | null;
    stripeCheckoutSessionId?: string | null;
    stripePaymentIntentId?: string | null;
    booking: {
        id: string;
        bookingCode: string;
        customerName: string;
        customerEmail: string;
        userId?: string | null;
        trip: { startsAt: string; timeZone: string; route?: { name: string } | null };
    };
};

export type AdminCustomer = {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    registered: boolean;
    account_status: string | null;
    bookings: number;
    last_activity: string | null;
};

export const adminDataApi = {
    bookings: (params: PageQuery & { status?: string; type?: string }) =>
        getPage<AdminBooking>("/bookings", params),
    payments: (params: PageQuery & { status?: string }) =>
        getPage<AdminPayment>("/payments", params),
    customers: (params: PageQuery & { status?: string; type?: string }) =>
        getPage<AdminCustomer>("/customers", params),
};

export function money(amount: number | string, currency: string) {
    const value = Number(amount);
    if (currency.toUpperCase() === "CAD") {
        return `C$${new Intl.NumberFormat("en-CA", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        }).format(value)}`;
    }
    return new Intl.NumberFormat("en-CA", { style: "currency", currency }).format(value);
}

export function localDateTime(value: string, timeZone = "America/Toronto") {
    return new Intl.DateTimeFormat("en-CA", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone,
    }).format(new Date(value));
}

export function statusTone(status: string) {
    if (["SUCCEEDED", "CONFIRMED", "ACTIVE"].includes(status))
        return "bg-emerald-50 text-emerald-700 ring-emerald-600/15";
    if (
        ["PENDING_PAYMENT", "CHECKOUT_PENDING", "CREATED", "REQUESTED", "REFUND_PENDING"].includes(
            status,
        )
    )
        return "bg-amber-50 text-amber-700 ring-amber-600/15";
    if (["FAILED", "CANCELLED", "EXPIRED", "BLOCKED"].includes(status))
        return "bg-rose-50 text-rose-700 ring-rose-600/15";
    return "bg-slate-100 text-slate-600 ring-slate-500/15";
}
