import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, CreditCard, Search } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { adminDataApi, localDateTime, money, statusTone } from "../../../lib/adminData";
import BookingTabs from "../../bookings/components/BookingTabs";

const statuses = [
    "CREATED",
    "CHECKOUT_PENDING",
    "SUCCEEDED",
    "FAILED",
    "CANCELLED",
    "REFUND_PENDING",
    "PARTIALLY_REFUNDED",
    "REFUNDED",
];

export default function PaymentsPage() {
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState("ALL");
    const [from, setFrom] = useState("");
    const [to, setTo] = useState("");
    const [page, setPage] = useState(1);
    const params = useMemo(
        () => ({
            page,
            limit: 20,
            search: search || undefined,
            status: status === "ALL" ? undefined : status,
            from: from || undefined,
            to: to || undefined,
        }),
        [page, search, status, from, to],
    );
    const query = useQuery({
        queryKey: ["admin-payments", params],
        queryFn: () => adminDataApi.payments(params),
    });
    const data = query.data;
    return (
        <div className="space-y-5">
            <header>
                <p className="text-xs font-bold tracking-[.18em] text-orange-600 uppercase">
                    Booking management
                </p>
                <h1 className="mt-1 text-2xl font-bold text-slate-900">Payments</h1>
                <p className="mt-1 text-sm text-slate-500">
                    Review Stripe payment attempts, refunds and their linked bookings.
                </p>
            </header>
            <BookingTabs />
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row">
                    <div className="relative flex-1">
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
                            placeholder="Search booking, customer or Stripe reference…"
                            className="w-full rounded-xl border border-slate-200 py-2.5 pr-3 pl-10 text-sm outline-none focus:border-orange-400"
                        />
                    </div>
                    <select
                        value={status}
                        onChange={(e) => {
                            setStatus(e.target.value);
                            setPage(1);
                        }}
                        className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    >
                        <option value="ALL">All payment statuses</option>
                        {statuses.map((s) => (
                            <option key={s} value={s}>
                                {s.replaceAll("_", " ")}
                            </option>
                        ))}
                    </select>
                    <label className="flex items-center gap-2 rounded-xl border border-slate-200 px-3">
                        <span className="text-xs text-slate-400">From</span>
                        <input
                            type="date"
                            aria-label="Payment date from"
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
                            aria-label="Payment date to"
                            value={to}
                            onChange={(e) => {
                                setTo(e.target.value);
                                setPage(1);
                            }}
                            className="bg-transparent py-2 text-sm outline-none"
                        />
                    </label>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[980px] text-left text-sm">
                        <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] tracking-wide text-slate-400 uppercase">
                            <tr>
                                {[
                                    "Payment",
                                    "Booking",
                                    "Customer",
                                    "Trip",
                                    "Amount",
                                    "Status",
                                    "Created",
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
                                        colSpan={7}
                                        className="px-4 py-14 text-center text-slate-500"
                                    >
                                        Loading payments…
                                    </td>
                                </tr>
                            ) : query.isError ? (
                                <tr>
                                    <td
                                        colSpan={7}
                                        className="px-4 py-14 text-center text-rose-600"
                                    >
                                        Could not load payments.
                                    </td>
                                </tr>
                            ) : !data?.items.length ? (
                                <tr>
                                    <td
                                        colSpan={7}
                                        className="px-4 py-14 text-center text-slate-500"
                                    >
                                        <CreditCard
                                            size={22}
                                            className="mx-auto mb-2 text-slate-300"
                                        />
                                        No payments match these filters.
                                    </td>
                                </tr>
                            ) : (
                                data.items.map((p) => (
                                    <tr key={p.id} className="hover:bg-slate-50/70">
                                        <td className="px-4 py-4">
                                            <p className="font-semibold text-slate-800">
                                                {p.provider}
                                            </p>
                                            <p
                                                className="mt-1 max-w-48 truncate font-mono text-[10px] text-slate-400"
                                                title={
                                                    p.stripePaymentIntentId ??
                                                    p.stripeCheckoutSessionId ??
                                                    p.id
                                                }
                                            >
                                                {p.stripePaymentIntentId ??
                                                    p.stripeCheckoutSessionId ??
                                                    p.id}
                                            </p>
                                        </td>
                                        <td className="px-4 py-4 font-bold text-slate-900">
                                            {p.booking.bookingCode}
                                        </td>
                                        <td className="px-4 py-4">
                                            <p className="font-medium text-slate-800">
                                                {p.booking.customerName}
                                            </p>
                                            <p className="mt-1 text-xs text-slate-500">
                                                {p.booking.customerEmail}
                                            </p>
                                            <span className="mt-1 inline-flex text-[10px] text-slate-400">
                                                {p.booking.userId ? "Account" : "Guest"}
                                            </span>
                                        </td>
                                        <td className="px-4 py-4">
                                            <p className="text-slate-700">
                                                {p.booking.trip.route?.name ?? "—"}
                                            </p>
                                            <p className="mt-1 text-xs text-slate-400">
                                                {localDateTime(
                                                    p.booking.trip.startsAt,
                                                    p.booking.trip.timeZone,
                                                )}
                                            </p>
                                        </td>
                                        <td className="px-4 py-4 font-semibold text-slate-800">
                                            {money(p.amount, p.currency)}
                                        </td>
                                        <td className="px-4 py-4">
                                            <span
                                                className={`rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 ring-inset ${statusTone(p.status)}`}
                                            >
                                                {p.status.replaceAll("_", " ")}
                                            </span>
                                        </td>
                                        <td className="px-4 py-4 text-xs text-slate-500">
                                            {new Intl.DateTimeFormat("en-CA", {
                                                dateStyle: "medium",
                                                timeStyle: "short",
                                            }).format(new Date(p.createdAt))}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
                <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-xs text-slate-500">
                    <span>
                        {data?.pagination.total ?? 0} payments · Page{" "}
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
