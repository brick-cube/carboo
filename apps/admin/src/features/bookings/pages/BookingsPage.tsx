import { useEffect, useMemo, useState } from "react";
import { CalendarDays, CalendarClock, ChevronLeft, ChevronRight, CreditCard, Eye, Luggage, MapPin, Search, Ticket, UserRound, X } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { adminDataApi, localDateTime, money, statusTone, type AdminBooking } from "../../../lib/adminData";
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
    const [selectedBooking, setSelectedBooking] = useState<AdminBooking | null>(null);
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
    const data = query.data;
    useEffect(() => {
        if (!selectedBooking) return;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") setSelectedBooking(null);
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [selectedBooking]);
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
                    <table className="w-full min-w-[1280px] text-left text-sm">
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
                                    "Cancellation",
                                    "Details",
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
                                        colSpan={9}
                                        className="px-4 py-14 text-center text-slate-500"
                                    >
                                        Loading bookings…
                                    </td>
                                </tr>
                            ) : query.isError ? (
                                <tr>
                                    <td
                                        colSpan={9}
                                        className="px-4 py-14 text-center text-rose-600"
                                    >
                                        Could not load bookings.
                                    </td>
                                </tr>
                            ) : !data?.items.length ? (
                                <tr>
                                    <td
                                        colSpan={9}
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
                                            {b.cancellation && <p className="mt-2 text-[10px] text-amber-700">{b.cancellation.status === "APPROVED" ? "Cancelled automatically · no refund" : `Cancellation ${b.cancellation.status.toLowerCase()}`}</p>}
                                        </td>
                                        <td className="px-4 py-4">
                                            {b.cancellation ? <div className="max-w-48 text-[10px] leading-4 text-slate-500">{b.cancellation.reason ? `Reason: ${b.cancellation.reason}` : "No reason provided"}</div> : <span className="text-xs text-slate-400">—</span>}
                                        </td>
                                        <td className="px-4 py-4">
                                            <button
                                                type="button"
                                                onClick={() => setSelectedBooking(b)}
                                                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-orange-300 hover:bg-orange-50 hover:text-orange-700"
                                            >
                                                <Eye size={14} /> Details
                                            </button>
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
            {selectedBooking && <BookingDetailsModal booking={selectedBooking} onClose={() => setSelectedBooking(null)} />}
        </div>
    );
}

function BookingDetailsModal({ booking, onClose }: { booking: AdminBooking; onClose: () => void }) {
    const payment = booking.payments[0];
    const passengers = booking.seats.length;
    const baggageKg = Number(booking.baggageWeightKg ?? 10);
    const baggagePricePerPassenger = Number(booking.baggagePricePerPassenger ?? 0);
    const baggageTotal = Number(booking.baggageTotal ?? 0);
    const subtotal = Number(booking.subtotal ?? booking.seats.reduce((sum, seat) => sum + Number(seat.lineTotal), 0));
    const discount = Number(booking.discount ?? 0);
    const tax = Number(booking.tax ?? 0);

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm sm:p-6"
            onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}
        >
            <section role="dialog" aria-modal="true" aria-labelledby="booking-details-title" className="max-h-[92vh] w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl">
                <header className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-6">
                    <div className="min-w-0">
                        <p className="text-[10px] font-bold tracking-[.16em] text-orange-600 uppercase">Booking details</p>
                        <h2 id="booking-details-title" className="mt-1 truncate text-lg font-bold text-slate-900">{booking.bookingCode}</h2>
                        <p className="mt-1 text-xs text-slate-500">Created {localDateTime(booking.createdAt, booking.trip.timeZone)}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                        <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 ring-inset ${statusTone(booking.status)}`}>{booking.status.replaceAll("_", " ")}</span>
                        <button type="button" onClick={onClose} aria-label="Close booking details" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"><X size={18} /></button>
                    </div>
                </header>
                <div className="max-h-[calc(92vh-76px)] space-y-5 overflow-y-auto p-5 sm:p-6">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <DetailCard icon={<UserRound size={16} />} title="Customer">
                            <p className="font-semibold text-slate-900">{booking.customerName}</p>
                            <p className="mt-1 break-all text-xs text-slate-600">{booking.customerEmail}</p>
                            <p className="mt-1 text-xs text-slate-600">{booking.customerPhone || "No phone number"}</p>
                            <span className={`mt-2 inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${booking.userId ? "bg-indigo-50 text-indigo-700" : "bg-slate-100 text-slate-600"}`}>{booking.userId ? "Account booking" : "Guest booking"}</span>
                        </DetailCard>
                        <DetailCard icon={<CalendarClock size={16} />} title="Trip">
                            <p className="font-semibold text-slate-900">{booking.trip.route?.name ?? "Route"}</p>
                            <p className="mt-1 text-xs text-slate-600">Trip {booking.trip.tripCode} · {booking.trip.status.replaceAll("_", " ")}</p>
                            <p className="mt-1 text-xs text-slate-600">Departure: {localDateTime(booking.trip.startsAt, booking.trip.timeZone)}</p>
                            <p className="mt-1 text-xs text-slate-600">Arrival: {localDateTime(booking.trip.endsAt, booking.trip.timeZone)}</p>
                            <p className="mt-1 text-xs text-slate-600">Vehicle: {booking.trip.vehicle?.name ?? "—"}</p>
                        </DetailCard>
                    </div>

                    <DetailCard icon={<MapPin size={16} />} title="Journey and meeting points">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="rounded-xl bg-slate-50 p-3">
                                <p className="text-[10px] font-bold tracking-wide text-slate-400 uppercase">Boarding</p>
                                <p className="mt-1 font-semibold text-slate-900">{booking.boardingStopName}</p>
                                <p className="mt-1 text-xs text-slate-600">Pickup: {booking.boardingLocation || "No specific pickup point"}</p>
                            </div>
                            <div className="rounded-xl bg-slate-50 p-3">
                                <p className="text-[10px] font-bold tracking-wide text-slate-400 uppercase">Destination</p>
                                <p className="mt-1 font-semibold text-slate-900">{booking.droppingStopName}</p>
                                <p className="mt-1 text-xs text-slate-600">Drop-off: {booking.droppingLocation || "No specific drop-off point"}</p>
                            </div>
                        </div>
                    </DetailCard>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <DetailCard icon={<Ticket size={16} />} title={`Seats · ${passengers} ${passengers === 1 ? "passenger" : "passengers"}`}>
                            <div className="space-y-2">
                                {booking.seats.map((seat) => (
                                    <div key={seat.seatNumber} className="flex items-center justify-between gap-3 text-xs">
                                        <span className="text-slate-600">Seat {seat.seatNumber} · {seat.seatType.replaceAll("_", " ")}</span>
                                        <b className="text-slate-900">{money(seat.lineTotal, booking.currency)}</b>
                                    </div>
                                ))}
                            </div>
                        </DetailCard>
                        <DetailCard icon={<Luggage size={16} />} title="Baggage">
                            <p className="text-xs text-slate-700">
                                {baggagePricePerPassenger > 0
                                    ? `Up to ${baggageKg} kg per passenger · ${money(baggagePricePerPassenger, booking.currency)} × ${passengers}`
                                    : `Included allowance · ${baggageKg} kg per passenger × ${passengers}`}
                            </p>
                            {baggageTotal > 0 && <p className="mt-2 text-xs font-semibold text-slate-900">Additional baggage total: {money(baggageTotal, booking.currency)}</p>}
                        </DetailCard>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <DetailCard icon={<CreditCard size={16} />} title="Fare and payment">
                            <div className="space-y-1.5 text-xs">
                                <MoneyRow label="Subtotal" value={subtotal} currency={booking.currency} />
                                {discount > 0 && <MoneyRow label="Discount" value={-discount} currency={booking.currency} />}
                                {tax > 0 && <MoneyRow label="Tax" value={tax} currency={booking.currency} />}
                                {baggageTotal > 0 && <MoneyRow label="Baggage" value={baggageTotal} currency={booking.currency} />}
                                <div className="mt-2 flex justify-between border-t border-slate-100 pt-2 text-sm font-bold text-slate-900"><span>Total</span><span>{money(booking.totalAmount, booking.currency)}</span></div>
                            </div>
                            <div className="mt-3 border-t border-slate-100 pt-3 text-xs text-slate-600">
                                <p>Payment: <b className="text-slate-900">{payment?.status.replaceAll("_", " ") ?? "UNPAID"}</b>{payment ? ` · ${payment.provider}` : ""}</p>
                                {payment && <p className="mt-1">Charged amount: <b className="text-slate-900">{money(payment.amount, payment.currency)}</b></p>}
                                {payment?.paidAt && <p className="mt-1">Paid {localDateTime(payment.paidAt, booking.trip.timeZone)}</p>}
                                {payment?.stripeCheckoutSessionId && <p className="mt-1 break-all">Checkout session: {payment.stripeCheckoutSessionId}</p>}
                                {payment?.stripePaymentIntentId && <p className="mt-1 break-all">Payment intent: {payment.stripePaymentIntentId}</p>}
                                {payment?.failureMessage && <p className="mt-1 text-rose-600">{payment.failureMessage}</p>}
                            </div>
                        </DetailCard>
                        <DetailCard icon={<CalendarDays size={16} />} title="Booking activity">
                            <p className="text-xs text-slate-600">Booked: {localDateTime(booking.createdAt, booking.trip.timeZone)}</p>
                            {booking.confirmedAt && <p className="mt-1 text-xs text-slate-600">Confirmed: {localDateTime(booking.confirmedAt, booking.trip.timeZone)}</p>}
                            {booking.cancelledAt && <p className="mt-1 text-xs text-slate-600">Cancelled: {localDateTime(booking.cancelledAt, booking.trip.timeZone)}</p>}
                            {booking.expiresAt && <p className="mt-1 text-xs text-slate-600">Hold expiry: {localDateTime(booking.expiresAt, booking.trip.timeZone)}</p>}
                            {booking.cancellation && <p className="mt-2 rounded-lg bg-amber-50 p-2 text-xs text-amber-800">Cancellation {booking.cancellation.status.toLowerCase()}{booking.cancellation.reason ? ` · ${booking.cancellation.reason}` : ""}</p>}
                        </DetailCard>
                    </div>
                </div>
            </section>
        </div>
    );
}

function DetailCard({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
    return (
        <section className="rounded-xl border border-slate-200 p-4">
            <h3 className="mb-3 flex items-center gap-2 text-xs font-bold text-slate-800"><span className="text-orange-600">{icon}</span>{title}</h3>
            {children}
        </section>
    );
}

function MoneyRow({ label, value, currency }: { label: string; value: number; currency: string }) {
    return <div className="flex justify-between gap-3 text-slate-600"><span>{label}</span><span>{money(value, currency)}</span></div>;
}
