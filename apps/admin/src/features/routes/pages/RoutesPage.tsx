import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { MapPin, Plus, Search, Route as RouteIcon } from "lucide-react";
import { useRoutes, useUpdateRouteStatus } from "../hooks/useRoutes";
import { RouteStatusBadge } from "../components/RouteStatusBadge";
import type { RouteStatus } from "../types/route.types";

export function RoutesPage() {
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState<RouteStatus | "">("");
    const [page, setPage] = useState(1);
    const params = useMemo(
        () => ({
            page,
            limit: 10,
            ...(search.trim() ? { search: search.trim() } : {}),
            ...(status ? { status } : {}),
        }),
        [page, search, status],
    );
    const query = useRoutes(params);
    const statusMutation = useUpdateRouteStatus();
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
                        Routes
                    </h1>
                    <p className="mt-1 text-sm text-slate-500">
                        Manage journey paths and their ordered stops.
                    </p>
                </div>
                <Link
                    to="/routes/new"
                    className="inline-flex items-center gap-2 rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-700"
                >
                    <Plus size={17} /> Create route
                </Link>
            </div>
            <div className="flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-white p-3">
                <div className="relative min-w-[220px] flex-1">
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
                        placeholder="Search routes..."
                        className="w-full rounded-lg border border-slate-200 py-2.5 pr-3 pl-9 text-sm outline-none focus:border-orange-400"
                    />
                </div>
                <select
                    value={status}
                    onChange={(e) => {
                        setStatus(e.target.value as RouteStatus | "");
                        setPage(1);
                    }}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 outline-none"
                >
                    <option value="">All statuses</option>
                    <option value="ACTIVE">Active</option>
                    <option value="INACTIVE">Inactive</option>
                </select>
            </div>
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                {query.isLoading ? (
                    <div className="p-12 text-center text-sm text-slate-500">Loading routes...</div>
                ) : query.isError ? (
                    <div className="p-12 text-center text-sm text-rose-600">
                        Unable to load routes. Please refresh.
                    </div>
                ) : items.length === 0 ? (
                    <div className="p-12 text-center">
                        <RouteIcon className="mx-auto text-slate-300" size={30} />
                        <h3 className="mt-3 text-sm font-semibold text-slate-800">
                            No routes found
                        </h3>
                        <p className="mt-1 text-sm text-slate-500">
                            Create a route to start defining journeys.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[760px] text-left text-sm">
                            <thead className="bg-slate-50 text-xs tracking-wide text-slate-500 uppercase">
                                <tr>
                                    <th className="px-5 py-3">Route</th>
                                    <th className="px-5 py-3">Stops</th>
                                    <th className="px-5 py-3">Trips</th>
                                    <th className="px-5 py-3">Templates</th>
                                    <th className="px-5 py-3">Status</th>
                                    <th className="px-5 py-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {items.map((route) => (
                                    <tr key={route.id} className="hover:bg-slate-50/70">
                                        <td className="px-5 py-4">
                                            <Link
                                                to={`/routes/${route.id}`}
                                                className="font-semibold text-slate-900 hover:text-orange-700"
                                            >
                                                {route.name}
                                            </Link>
                                            {route.description && (
                                                <p className="mt-1 max-w-sm truncate text-xs text-slate-500">
                                                    {route.description}
                                                </p>
                                            )}
                                        </td>
                                        <td className="px-5 py-4">
                                            <span className="inline-flex items-center gap-1.5 text-slate-600">
                                                <MapPin size={14} />
                                                {route.stops?.length ?? 0} stops
                                            </span>
                                        </td>
                                        <td className="px-5 py-4 text-slate-600">
                                            {route._count?.trips ?? "—"}
                                        </td>
                                        <td className="px-5 py-4 text-slate-600">
                                            {route._count?.templates ?? "—"}
                                        </td>
                                        <td className="px-5 py-4">
                                            <RouteStatusBadge status={route.status} />
                                        </td>
                                        <td className="px-5 py-4">
                                            <div className="flex items-center justify-end gap-3">
                                                <Link
                                                    to={`/routes/${route.id}`}
                                                    className="text-xs font-semibold text-slate-600 hover:text-orange-700"
                                                >
                                                    View
                                                </Link>
                                                <Link
                                                    to={`/routes/${route.id}/edit`}
                                                    className="text-xs font-semibold text-orange-700 hover:text-orange-800"
                                                >
                                                    Edit
                                                </Link>
                                                <button
                                                    disabled={statusMutation.isPending}
                                                    onClick={() =>
                                                        statusMutation.mutate({
                                                            id: route.id,
                                                            status:
                                                                route.status === "ACTIVE"
                                                                    ? "INACTIVE"
                                                                    : "ACTIVE",
                                                        })
                                                    }
                                                    className="text-xs font-semibold text-slate-500 hover:text-slate-900 disabled:opacity-50"
                                                >
                                                    {route.status === "ACTIVE"
                                                        ? "Deactivate"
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
                            routes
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
