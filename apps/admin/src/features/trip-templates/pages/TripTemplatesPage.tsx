import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarClock, Clock3, Plus, Search } from "lucide-react";
import { useTripTemplates, useUpdateTripTemplateStatus } from "../hooks/useTripTemplates";
import { TemplateStatusBadge } from "../components/TemplateStatusBadge";
import { recurrenceLabel } from "../utils/trip-template.utils";
import type { RecurrenceType, TripTemplateStatus } from "../types/trip-template.types";

export function TripTemplatesPage() {
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState<TripTemplateStatus | "">("");
    const [recurrenceType, setRecurrenceType] = useState<RecurrenceType | "">("");
    const [page, setPage] = useState(1);
    const params = useMemo(
        () => ({
            page,
            limit: 10,
            ...(search.trim() ? { search: search.trim() } : {}),
            ...(status ? { status } : {}),
            ...(recurrenceType ? { recurrenceType } : {}),
        }),
        [page, search, status, recurrenceType],
    );
    const query = useTripTemplates(params);
    const statusMutation = useUpdateTripTemplateStatus();
    const items = query.data?.items ?? [];
    const pagination = query.data?.pagination;
    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <p className="text-xs font-semibold tracking-[.16em] text-orange-600 uppercase">
                        Operations
                    </p>
                    <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                        Trip templates
                    </h1>
                    <p className="mt-1 text-sm text-slate-500">
                        Set up recurring services, departure times and fares.
                    </p>
                </div>
                <Link
                    to="/trip-templates/new"
                    className="inline-flex items-center gap-2 rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-700"
                >
                    <Plus size={17} /> Create template
                </Link>
            </div>
            <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-3 md:grid-cols-[minmax(220px,1fr)_180px_180px]">
                <div className="relative">
                    <Search
                        size={16}
                        className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
                    />
                    <input
                        value={search}
                        onChange={(e) => {
                            setSearch(e.target.value);
                            setPage(1);
                        }}
                        placeholder="Search templates..."
                        className="w-full rounded-lg border border-slate-200 py-2.5 pr-3 pl-9 text-sm outline-none focus:border-orange-400"
                    />
                </div>
                <select
                    value={status}
                    onChange={(e) => {
                        setStatus(e.target.value as TripTemplateStatus | "");
                        setPage(1);
                    }}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                >
                    <option value="">All statuses</option>
                    <option value="ACTIVE">Active</option>
                    <option value="PAUSED">Paused</option>
                    <option value="ARCHIVED">Archived</option>
                </select>
                <select
                    value={recurrenceType}
                    onChange={(e) => {
                        setRecurrenceType(e.target.value as RecurrenceType | "");
                        setPage(1);
                    }}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                >
                    <option value="">All recurrence</option>
                    <option value="DAILY">Daily</option>
                    <option value="WEEKLY">Weekly</option>
                    <option value="CUSTOM">Custom</option>
                </select>
            </div>
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                {query.isLoading ? (
                    <div className="p-12 text-center text-sm text-slate-500">
                        Loading trip templates...
                    </div>
                ) : query.isError ? (
                    <div className="p-12 text-center text-sm text-rose-600">
                        Unable to load trip templates. Please refresh.
                    </div>
                ) : items.length === 0 ? (
                    <div className="p-12 text-center">
                        <CalendarClock className="mx-auto text-slate-300" size={32} />
                        <h3 className="mt-3 text-sm font-semibold text-slate-800">
                            No trip templates found
                        </h3>
                        <p className="mt-1 text-sm text-slate-500">
                            Create a recurring service to get started.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[900px] text-left text-sm">
                            <thead className="bg-slate-50 text-xs tracking-wide text-slate-500 uppercase">
                                <tr>
                                    <th className="px-5 py-3">Template</th>
                                    <th className="px-5 py-3">Route</th>
                                    <th className="px-5 py-3">Recurrence</th>
                                    <th className="px-5 py-3">Departure / arrival</th>
                                    <th className="px-5 py-3">Vehicle</th>
                                    <th className="px-5 py-3">Status</th>
                                    <th className="px-5 py-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {items.map((template) => (
                                    <tr key={template.id} className="hover:bg-slate-50/70">
                                        <td className="px-5 py-4">
                                            <Link
                                                to={`/trip-templates/${template.id}`}
                                                className="font-semibold text-slate-900 hover:text-orange-700"
                                            >
                                                {template.name}
                                            </Link>
                                            <p className="mt-1 text-xs text-slate-500">
                                                {template.startsOn?.slice(0, 10)}
                                                {template.endsOn
                                                    ? ` – ${template.endsOn.slice(0, 10)}`
                                                    : " · No end date"}
                                            </p>
                                        </td>
                                        <td className="px-5 py-4 text-slate-600">
                                            {template.route?.name ?? "—"}
                                        </td>
                                        <td className="px-5 py-4 text-slate-600">
                                            {recurrenceLabel(
                                                template.recurrenceType,
                                                template.weekdays ?? [],
                                            )}
                                        </td>
                                        <td className="px-5 py-4">
                                            <span className="inline-flex items-center gap-1.5 text-slate-700">
                                                <Clock3 size={14} />
                                                {template.departureTime} – {template.arrivalTime}
                                                {template.arrivalDayOffset
                                                    ? ` (+${template.arrivalDayOffset}d)`
                                                    : ""}
                                            </span>
                                            <p className="mt-1 text-xs text-slate-400">
                                                {template.timeZone}
                                            </p>
                                        </td>
                                        <td className="px-5 py-4 text-slate-600">
                                            {template.vehicle?.name ?? "—"}
                                        </td>
                                        <td className="px-5 py-4">
                                            <TemplateStatusBadge status={template.status} />
                                        </td>
                                        <td className="px-5 py-4">
                                            <div className="flex items-center justify-end gap-3">
                                                <Link
                                                    to={`/trip-templates/${template.id}`}
                                                    className="text-xs font-semibold text-slate-600 hover:text-orange-700"
                                                >
                                                    View
                                                </Link>
                                                <Link
                                                    to={`/trip-templates/${template.id}/edit`}
                                                    className="text-xs font-semibold text-orange-700 hover:text-orange-800"
                                                >
                                                    Edit
                                                </Link>
                                                {template.status === "ACTIVE" && (
                                                    <Link
                                                        to={`/trips/generate?templateId=${template.id}`}
                                                        className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
                                                    >
                                                        Generate
                                                    </Link>
                                                )}
                                                <button
                                                    disabled={statusMutation.isPending}
                                                    onClick={() =>
                                                        statusMutation.mutate({
                                                            id: template.id,
                                                            status:
                                                                template.status === "ACTIVE"
                                                                    ? "PAUSED"
                                                                    : "ACTIVE",
                                                        })
                                                    }
                                                    className="text-xs font-semibold text-slate-500 hover:text-slate-900 disabled:opacity-50"
                                                >
                                                    {template.status === "ACTIVE"
                                                        ? "Pause"
                                                        : "Activate"}
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
                {!query.isLoading && !query.isError && pagination && pagination.totalPages > 1 && (
                    <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-sm">
                        <span className="text-slate-500">
                            Page {pagination.page} of {pagination.totalPages} · {pagination.total}{" "}
                            templates
                        </span>
                        <div className="flex gap-2">
                            <button
                                disabled={page <= 1}
                                onClick={() => setPage((p) => p - 1)}
                                className="rounded-lg border px-3 py-1.5 disabled:opacity-40"
                            >
                                Previous
                            </button>
                            <button
                                disabled={page >= pagination.totalPages}
                                onClick={() => setPage((p) => p + 1)}
                                className="rounded-lg border px-3 py-1.5 disabled:opacity-40"
                            >
                                Next
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
