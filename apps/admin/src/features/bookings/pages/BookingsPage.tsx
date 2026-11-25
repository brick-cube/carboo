import { useMemo, useState } from "react";
import { CalendarDays, Check, ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { adminDataApi, localDateTime, money, statusTone } from "../../../lib/adminData";
import BookingTabs from "../components/BookingTabs";

const statuses = [
    "PENDING_PAYMENT",
    "CONFIRMED",
    "CANCELLED",
    "EXPIRED",
    "PAYMENT_FAILED",
    "REFUNDED",
];

export default function BookingsPage() {
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState("ALL");
    const [type, setType] = useState("ALL");
    const [from, setFrom] = useState("");
    const [to, setTo] = useState("");
    const [page, setPage] = useState(1);
    const [actionError, setActionError] = useState("");
    const queryClient = useQueryClient();
    const params = useMemo(
        () => ({
            page,
            limit: 20,
            search: search || undefined,
            status: status === "ALL" ? undefined : status,
            type: type === "ALL" ? undefined : type,
            from: from || undefined,
            to: to || undefined,
        }),
        [page, search, status, type, from, to],
    );
    const query = useQuery({
        queryKey: ["admin-bookings", params],
        queryFn: () => adminDataApi.bookings(params),
    });
    const cancellationMutation = useMutation({
        mutationFn: ({
            bookingId,
            decision,
        }: {
            bookingId: string;
            decision: "APPROVED" | "REJECTED";
        }) => adminDataApi.decideCancellation(bookingId, decision),
        onSuccess: () => {
            setActionError("");
            void queryClient.invalidateQueries({ queryKey: ["admin-bookings"] });
        },
        onError: (error: any) =>
            setActionError(
                error?.response?.data?.error?.message ?? "Could not process cancellation request.",
            ),
    });
    const data = query.data;
    return (
        <div className="space-y-5">
            <header>
                <p className="text-xs font-bold tracking-[.18em] text-orange-600 uppercase">
                    Booking management
                </p>
                <h1 className="mt-1 text-2xl font-bold text-slate-900">Bookings</h1>
                <p className="mt-1 text-sm text-slate-500">
                    Track guest and account bookings, selected seats, fare and payment status.
                </p>
            </header>
            <BookingTabs />
            {actionError && (
                <p
                    role="alert"
                    className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
                >
                    {actionError}
                </p>
            )}
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <div className="flex flex-col gap-3 border-b border-slate-100 p-4">
                    <div className="relative">
                        <Search
                            size={17}
                            className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
                        />
                        <input
                            value={search}
                            onChange={(e) => {
                                setSearch(e.target.value);
                                setPage(1);
                            }}
                            placeholder="Search reference, passenger, email, route or vehicle…"
                            className="w-full rounded-xl border border-slate-200 py-2.5 pr-3 pl-10 text-sm outline-none focus:border-orange-400"
                        />
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <select
                            value={status}
                            onChange={(e) => {
                                setStatus(e.target.value);
                                setPage(1);
                            }}
                            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                        >
                            <option value="ALL">All booking statuses</option>
                            {statuses.map((s) => (
                                <option key={s} value={s}>
                                    {s.replaceAll("_", " ")}
                                </option>
                            ))}
                        </select>
                        <select
                            value={type}
                            onChange={(e) => {
                                setType(e.target.value);
                                setPage(1);
                            }}
                            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                        >
                            <option value="ALL">All customers</option>
                            <option value="ACCOUNT">Account bookings</option>
                            <option value="GUEST">Guest bookings</option>
                        </select>
                        <label className="flex items-center gap-2 rounded-xl border border-slate-200 px-3">
                            <CalendarDays size={14} className="text-slate-400" />
                            <input
                                type="date"
                                aria-label="Departure from"
                                value={from}
                                onChange={(e) => {
                                    setFrom(e.target.value);
                                    setPage(1);
                                }}
                                className="bg-transparent py-2 text-sm outline-none"
                            />
                        </label>
                        <label className="flex items-center gap-2 rounded-xl border border-slate-200 px-3">
                            <span className="text-xs text-slate-400">to</span>
                            <input
                                type="date"
                                aria-label="Departure to"
                                value={to}
                                onChange={(e) => {
                                    setTo(e.target.value);
                                    setPage(1);
                                }}
                                className="bg-transparent py-2 text-sm outline-none"
                            />
                        </label>
                    </div>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[1180px] text-left text-sm">
                        <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] tracking-wide text-slate-400 uppercase">
                            <tr>
                                {[
                                    "Booking",
                                    "Customer",
                                    "Departure",
                                    "Seats",
                                    "Total",
                                    "Payment",
                                    "Status",
                                    "Cancellation action",
                                ].map((h) => (
                                    <th key={h} className="px-4 py-3 font-semibold">
                                        {h}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {query.isLoading ? (
                                <tr>
                                    <td
                                        colSpan={8}
                                        className="px-4 py-14 text-center text-slate-500"
                                    >
                                        Loading bookings…
                                    </td>
                                </tr>
                            ) : query.isError ? (
                                <tr>
                                    <td
                                        colSpan={8}
                                        className="px-4 py-14 text-center text-rose-600"
                                    >
                                        Could not load bookings.
                                    </td>
                                </tr>
                            ) : !data?.items.length ? (
                                <tr>
                                    <td
                                        colSpan={8}
                                        className="px-4 py-14 text-center text-slate-500"
                                    >
                                        No bookings match these filters.
                                    </td>
                                </tr>
                            ) : (
                                data.items.map((b) => (
                                    <tr key={b.id} className="align-top hover:bg-slate-50/70">
                                        <td className="px-4 py-4">
                                            <p className="font-bold text-slate-900">
                                                {b.bookingCode}
                                            </p>
                                            <p className="mt-1 text-xs text-slate-400">
                                                {b.trip.tripCode}
                                            </p>
                                        </td>
                                        <td className="px-4 py-4">
                                            <p className="font-semibold text-slate-800">
                                                {b.customerName}
                                            </p>
                                            <p className="mt-1 text-xs text-slate-500">
                                                {b.customerEmail}
                                            </p>
                                            <span
                                                className={`mt-2 inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${b.userId ? "bg-indigo-50 text-indigo-700" : "bg-slate-100 text-slate-600"}`}
                                            >
                                                {b.userId ? "Account" : "Guest"}
                                            </span>
                                        </td>
                                        <td className="px-4 py-4">
                                            <p className="text-slate-800">
                                                {b.boardingStopName} → {b.droppingStopName}
                                            </p>
                                            <p className="mt-1 text-xs text-slate-500">
                                                {b.trip.route?.name ?? b.trip.vehicle?.name ?? "—"}
                                            </p>
                                            <p className="mt-1 text-xs text-slate-400">
                                                {localDateTime(b.trip.startsAt, b.trip.timeZone)}
                                            </p>
                                        </td>
                                        <td className="px-4 py-4 text-slate-600">
                                            {b.seats.map((s) => s.seatNumber).join(", ") || "—"}
                                        </td>
                                        <td className="px-4 py-4 font-semibold text-slate-800">
                                            {money(b.totalAmount, b.currency)}
                                        </td>
                                        <td className="px-4 py-4">
                                            <span
                                                className={`rounded-full px-2 py-1 text-[10px] font-bold ring-1 ring-inset ${statusTone(b.payments[0]?.status ?? "CREATED")}`}
                                            >
                                                {(b.payments[0]?.status ?? "UNPAID").replaceAll(
                                                    "_",
                                                    " ",
                                                )}
                                            </span>
                                        </td>
                                        <td className="px-4 py-4">
                                            <span
                                                className={`rounded-full px-2 py-1 text-[10px] font-bold ring-1 ring-inset ${statusTone(b.status)}`}
                                            >
                                                {b.status.replaceAll("_", " ")}
                                            </span>
                                            {b.cancellation && (
                                                <p className="mt-2 text-[10px] text-amber-700">
                                                    Cancellation{" "}
                                                    {b.cancellation.status.toLowerCase()}
                                                </p>
                                            )}
                                        </td>
                                        <td className="px-4 py-4">
                                            {b.cancellation?.status === "REQUESTED" ? (
                                                <div className="flex flex-col items-start gap-2">
                                                    {b.cancellation.reason && (
                                                        <p className="max-w-48 text-[10px] leading-4 text-slate-500">
                                                            Reason: {b.cancellation.reason}
                                                        </p>
                                                    )}
                                                    <button
                                                        disabled={cancellationMutation.isPending}
                                                        onClick={() =>
                                                            cancellationMutation.mutate({
                                                                bookingId: b.id,
                                                                decision: "APPROVED",
                                                            })
                                                        }
                                                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[10px] font-bold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                                                    >
                                                        <Check size={13} /> Approve · no refund
                                                    </button>
                                                    <button
                                                        disabled={cancellationMutation.isPending}
                                                        onClick={() =>
                                                            cancellationMutation.mutate({
                                                                bookingId: b.id,
                                                                decision: "REJECTED",
                                                            })
                                                        }
                                                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[10px] font-semibold text-slate-600 transition hover:border-rose-200 hover:text-rose-700 disabled:opacity-50"
                                                    >
                                                        <X size={13} /> Reject
                                                    </button>
                                                </div>
                                            ) : (
                                                <span className="text-xs text-slate-400">—</span>
                                            )}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
                <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-xs text-slate-500">
                    <span>
                        {data?.pagination.total ?? 0} bookings · Page{" "}
                        {data?.pagination.page ?? page} of {data?.pagination.totalPages ?? 1}
                    </span>
                    <div className="flex gap-2">
                        <button
                            disabled={page <= 1 || query.isFetching}
                            onClick={() => setPage((p) => p - 1)}
                            className="rounded-lg border border-slate-200 p-2 disabled:opacity-40"
                        >
                            <ChevronLeft size={15} />
                        </button>
                        <button
                            disabled={
                                page >= (data?.pagination.totalPages ?? 1) || query.isFetching
                            }
                            onClick={() => setPage((p) => p + 1)}
                            className="rounded-lg border border-slate-200 p-2 disabled:opacity-40"
                        >
                            <ChevronRight size={15} />
                        </button>
                    </div>
                </div>
            </section>
        </div>
    );
}
