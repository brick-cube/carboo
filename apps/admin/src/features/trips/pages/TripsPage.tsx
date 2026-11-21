import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, ChevronLeft, ChevronRight, Plus, Search, WandSparkles } from "lucide-react";
import { useTrips } from "../hooks/useTrips";
import type { TripStatus } from "../types/trip.types";
import TripStatusBadge from "../components/TripStatusBadge";
import { formatDateTime } from "../utils";

const statuses = [
    "ALL",
    "DRAFT",
    "SCHEDULED",
    "BOARDING",
    "IN_PROGRESS",
    "COMPLETED",
    "CANCELLED",
] as const;
export default function TripsPage() {
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState<(typeof statuses)[number]>("ALL");
    const [page, setPage] = useState(1);
    const params = useMemo(
        () => ({
            page,
            limit: 15,
            search: search || undefined,
            status: status === "ALL" ? undefined : (status as TripStatus),
        }),
        [page, search, status],
    );
    const query = useTrips(params);
    const trips = query.data?.items ?? [];
    const pagination = query.data?.pagination;
    return (
        <div className="space-y-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                    <p className="text-xs font-bold tracking-[.18em] text-orange-600 uppercase">
                        Operations
                    </p>
                    <h1 className="mt-1 text-2xl font-bold text-slate-900">Trips</h1>
                    <p className="mt-1 text-sm text-slate-500">
                        Dated departures are the bookable inventory generated from recurring
                        templates or created for one-off service.
                    </p>
                </div>
                <div className="flex gap-2">
                    <Link
                        to="/trips/generate"
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700"
                    >
                        <WandSparkles size={16} /> Generate from template
                    </Link>
                    <Link
                        to="/trips/new"
                        className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white"
                    >
                        <Plus size={17} /> Create one-off trip
                    </Link>
                </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
                <Stat
                    label="Trips shown"
                    value={String(trips.length)}
                    icon={<CalendarDays size={18} />}
                />
                <Stat
                    label="Scheduled"
                    value={String(trips.filter((t) => t.status === "SCHEDULED").length)}
                />
                <Stat
                    label="In progress"
                    value={String(trips.filter((t) => t.status === "IN_PROGRESS").length)}
                />
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <div className="flex flex-col gap-3 md:flex-row">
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
                            placeholder="Search trip code, route or vehicle…"
                            className="w-full rounded-xl border border-slate-200 py-2.5 pr-3 pl-10 text-sm outline-none focus:border-orange-400"
                        />
                    </div>
                    <select
                        value={status}
                        onChange={(e) => {
                            setStatus(e.target.value as typeof status);
                            setPage(1);
                        }}
                        className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                    >
                        {statuses.map((s) => (
                            <option key={s} value={s}>
                                {s === "ALL" ? "All statuses" : s.replaceAll("_", " ")}
                            </option>
                        ))}
                    </select>
                </div>
                <div className="mt-4 overflow-x-auto">
                    <table className="w-full min-w-[850px] text-left text-sm">
                        <thead className="border-b border-slate-100 text-xs tracking-wide text-slate-400 uppercase">
                            <tr>
                                {[
                                    "Trip",
                                    "Route",
                                    "Vehicle",
                                    "Departure",
                                    "Bookings",
                                    "Status",
                                    "",
                                ].map((h) => (
                                    <th key={h} className="px-3 py-3 font-semibold">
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
                                        className="px-3 py-12 text-center text-slate-500"
                                    >
                                        Loading trips…
                                    </td>
                                </tr>
                            ) : query.isError ? (
                                <tr>
                                    <td
                                        colSpan={7}
                                        className="px-3 py-12 text-center text-rose-600"
                                    >
                                        Could not load trips. Verify the API connection.
                                    </td>
                                </tr>
                            ) : trips.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={7}
                                        className="px-3 py-12 text-center text-slate-500"
                                    >
                                        No trips found. Create a trip or generate trips from a
                                        template.
                                    </td>
                                </tr>
                            ) : (
                                trips.map((trip) => (
                                    <tr key={trip.id} className="hover:bg-slate-50">
                                        <td className="px-3 py-4">
                                            <Link
                                                className="font-semibold text-slate-900 hover:text-orange-600"
                                                to={`/trips/${trip.id}`}
                                            >
                                                {trip.code ??
                                                    trip.tripCode ??
                                                    `TR-${trip.id.slice(0, 8).toUpperCase()}`}
                                            </Link>
                                            <p className="mt-1 text-xs text-slate-400">
                                                {trip.template?.name ?? "Manual trip"}
                                            </p>
                                        </td>
                                        <td className="px-3 py-4 font-medium text-slate-700">
                                            {trip.route?.name ?? "—"}
                                        </td>
                                        <td className="px-3 py-4 text-slate-600">
                                            {trip.vehicle?.name ?? "—"}
                                            <p className="text-xs text-slate-400">
                                                {trip.vehicle?.registrationNumber}
                                            </p>
                                        </td>
                                        <td className="px-3 py-4 text-slate-600">
                                            {formatDateTime(trip.startsAt, trip.timeZone)}
                                        </td>
                                        <td className="px-3 py-4 text-slate-600">
                                            {trip._count?.bookings ?? "—"}
                                        </td>
                                        <td className="px-3 py-4">
                                            <TripStatusBadge status={trip.status} />
                                        </td>
                                        <td className="px-3 py-4 text-right">
                                            <Link
                                                to={`/trips/${trip.id}`}
                                                className="font-semibold text-orange-600 hover:text-orange-700"
                                            >
                                                View
                                            </Link>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 text-sm text-slate-500">
                    <span>
                        Page {pagination?.page ?? page} of {pagination?.totalPages ?? 1}
                    </span>
                    <div className="flex gap-2">
                        <button
                            disabled={page <= 1}
                            onClick={() => setPage((p) => p - 1)}
                            className="rounded-lg border p-2 disabled:opacity-30"
                        >
                            <ChevronLeft size={16} />
                        </button>
                        <button
                            disabled={page >= (pagination?.totalPages ?? 1)}
                            onClick={() => setPage((p) => p + 1)}
                            className="rounded-lg border p-2 disabled:opacity-30"
                        >
                            <ChevronRight size={16} />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
function Stat({ label, value, icon }: { label: string; value: string; icon?: React.ReactNode }) {
    return (
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between text-slate-400">
                <span className="text-xs font-semibold tracking-wide uppercase">{label}</span>
                {icon}
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
        </div>
    );
}
