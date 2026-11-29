import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CalendarDays, MapPin, Pencil, Route as RouteIcon } from "lucide-react";
import { useRoute } from "../hooks/useRoutes";
import { RouteStatusBadge } from "../components/RouteStatusBadge";

export function RouteDetailsPage() {
    const { id = "" } = useParams();
    const query = useRoute(id);
    if (query.isLoading) return <div className="p-8 text-sm text-slate-500">Loading route...</div>;
    if (query.isError || !query.data)
        return (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
                Unable to load this route.
            </div>
        );
    const route = query.data;
    return (
        <div className="mx-auto max-w-5xl space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <Link
                    to="/routes"
                    className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900"
                >
                    <ArrowLeft size={16} /> Back to routes
                </Link>
                <Link
                    to={`/routes/${id}/edit`}
                    className="inline-flex items-center gap-2 rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-700"
                >
                    <Pencil size={15} /> Edit route
                </Link>
            </div>
            <section className="rounded-xl border border-slate-200 bg-white p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <p className="text-xs font-semibold tracking-[.16em] text-orange-600 uppercase">
                            Route details
                        </p>
                        <h1 className="mt-2 text-2xl font-bold text-slate-900">{route.name}</h1>
                        {route.description && (
                            <p className="mt-2 max-w-2xl text-sm text-slate-500">
                                {route.description}
                            </p>
                        )}
                    </div>
                    <RouteStatusBadge status={route.status} />
                </div>
                <div className="mt-6 grid gap-3 sm:grid-cols-3">
                    <Metric
                        icon={<MapPin size={17} />}
                        label="Total stops"
                        value={route.stops.length}
                    />
                    <Metric
                        icon={<RouteIcon size={17} />}
                        label="Trips"
                        value={route._count?.trips ?? 0}
                    />
                    <Metric
                        icon={<CalendarDays size={17} />}
                        label="Trip templates"
                        value={route._count?.templates ?? 0}
                    />
                </div>
            </section>
            <section className="rounded-xl border border-slate-200 bg-white p-6">
                <div className="mb-5">
                    <h2 className="text-base font-semibold text-slate-900">Journey sequence</h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Stops are shown in the order passengers travel.
                    </p>
                </div>
                <div className="space-y-0">
                    {route.stops
                        .slice()
                        .sort((a, b) => a.stopIndex - b.stopIndex)
                        .map((stop, index) => (
                            <div key={stop.id} className="relative flex gap-4 pb-7 last:pb-0">
                                <div className="flex w-8 shrink-0 flex-col items-center">
                                    <span className="z-10 flex h-8 w-8 items-center justify-center rounded-full border border-orange-200 bg-orange-50 text-xs font-bold text-orange-700">
                                        {index + 1}
                                    </span>
                                    {index < route.stops.length - 1 && (
                                        <span className="absolute top-8 bottom-0 w-px bg-slate-200" />
                                    )}
                                </div>
                                <div className="min-w-0 pt-1">
                                    <h3 className="font-semibold text-slate-900">{stop.name}</h3>
                                    {stop.description && (
                                        <p className="mt-1 text-xs text-slate-400">
                                            {stop.description}
                                        </p>
                                    )}
                                    {stop.pickupLocations?.length > 0 && (
                                        <div className="mt-3 rounded-lg bg-orange-50/70 p-3">
                                            <p className="text-[10px] font-bold tracking-wide text-orange-800 uppercase">Pickup locations</p>
                                            <ul className="mt-1.5 space-y-1 text-xs text-slate-600">
                                                {stop.pickupLocations.map((location) => <li key={location}>{location}</li>)}
                                            </ul>
                                        </div>
                                    )}
                                    {stop.latitude != null && stop.longitude != null && (
                                        <p className="mt-2 text-xs text-slate-400 tabular-nums">
                                            {stop.latitude}, {stop.longitude}
                                        </p>
                                    )}
                                </div>
                            </div>
                        ))}
                </div>
            </section>
        </div>
    );
}
function Metric({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
    return (
        <div className="rounded-lg bg-slate-50 p-4">
            <div className="flex items-center gap-2 text-slate-400">
                {icon}
                <span className="text-xs font-medium">{label}</span>
            </div>
            <p className="mt-2 text-xl font-bold text-slate-900">{value}</p>
        </div>
    );
}
