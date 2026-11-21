import { Link, useParams } from "react-router-dom";
import {
    ArrowLeft,
    CalendarClock,
    Clock3,
    Pencil,
    Route as RouteIcon,
    Users,
    Wallet,
    CalendarRange,
} from "lucide-react";
import { useTripTemplate } from "../hooks/useTripTemplates";
import { TemplateStatusBadge } from "../components/TemplateStatusBadge";
import { formatTemplateDate, recurrenceLabel, WEEKDAYS } from "../utils/trip-template.utils";

export function TripTemplateDetailsPage() {
    const { id = "" } = useParams();
    const query = useTripTemplate(id);
    if (query.isLoading)
        return <div className="p-8 text-sm text-slate-500">Loading trip template...</div>;
    if (query.isError || !query.data)
        return (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
                Unable to load this trip template.
            </div>
        );
    const t = query.data;
    const stops = t.stops.slice().sort((a, b) => (a.stopIndex ?? 0) - (b.stopIndex ?? 0));
    return (
        <div className="mx-auto max-w-5xl space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <Link
                    to="/trip-templates"
                    className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900"
                >
                    <ArrowLeft size={16} /> Back to templates
                </Link>
                <div className="flex gap-2">
                    {t.status === "ACTIVE" && (
                        <Link
                            to={`/trips/generate?templateId=${id}`}
                            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                        >
                            <CalendarRange size={15} /> Generate trips
                        </Link>
                    )}
                    <Link
                        to={`/trip-templates/${id}/edit`}
                        className="inline-flex items-center gap-2 rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-700"
                    >
                        <Pencil size={15} /> Edit template
                    </Link>
                </div>
            </div>
            <section className="rounded-xl border border-slate-200 bg-white p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <p className="text-xs font-semibold tracking-[.16em] text-orange-600 uppercase">
                            Recurring service
                        </p>
                        <h1 className="mt-2 text-2xl font-bold text-slate-900">{t.name}</h1>
                        <p className="mt-1 text-sm text-slate-500">
                            {t.description || "No description provided."}
                        </p>
                    </div>
                    <TemplateStatusBadge status={t.status} />
                </div>
                <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                    <Metric
                        icon={<RouteIcon size={17} />}
                        label="Route"
                        value={t.route?.name ?? "—"}
                    />
                    <Metric
                        icon={<Users size={17} />}
                        label="Vehicle"
                        value={t.vehicle?.name ?? "—"}
                    />
                    <Metric icon={<Clock3 size={17} />} label="Departure" value={t.departureTime} />
                    <Metric
                        icon={<Clock3 size={17} />}
                        label="Expected arrival"
                        value={`${t.arrivalTime}${t.arrivalDayOffset ? ` (+${t.arrivalDayOffset}d)` : ""}`}
                    />
                    <Metric
                        icon={<CalendarClock size={17} />}
                        label="Recurrence"
                        value={recurrenceLabel(t.recurrenceType, t.weekdays ?? [])}
                    />
                </div>
            </section>
            <section className="grid gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <h2 className="text-sm font-semibold text-slate-900">Schedule window</h2>
                    <div className="mt-4 space-y-3 text-sm">
                        <Info label="Starts" value={formatTemplateDate(t.startsOn)} />
                        <Info label="Ends" value={formatTemplateDate(t.endsOn)} />
                        <Info label="Timezone" value={t.timeZone} />
                        <Info label="Duration" value={`${t.durationMinutes} minutes`} />
                        <Info
                            label="Operating days"
                            value={
                                t.recurrenceType === "DAILY"
                                    ? "Every day"
                                    : WEEKDAYS.filter((d) => t.weekdays.includes(d.value))
                                          .map((d) => d.label)
                                          .join(", ") || "Not specified"
                            }
                        />
                    </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <h2 className="text-sm font-semibold text-slate-900">Assigned vehicle</h2>
                    <div className="mt-4 space-y-3 text-sm">
                        <Info label="Vehicle" value={t.vehicle?.name ?? "—"} />
                        <Info label="Registration" value={t.vehicle?.registrationNumber ?? "—"} />
                        <Info label="Seats" value={t.vehicle?.totalSeats?.toString() ?? "—"} />
                        <Info label="Timezone" value={t.timeZone} />
                    </div>
                </div>
            </section>
            <section className="rounded-xl border border-slate-200 bg-white p-5">
                <h2 className="text-sm font-semibold text-slate-900">Stop schedule</h2>
                <p className="mt-1 text-xs text-slate-500">
                    Offsets are minutes from the scheduled departure time.
                </p>
                <div className="mt-4 space-y-0">
                    {stops.map((stop, i) => (
                        <div
                            key={stop.id ?? stop.routeStopId}
                            className="relative flex gap-4 pb-6 last:pb-0"
                        >
                            <div className="flex w-8 shrink-0 flex-col items-center">
                                <span className="z-10 flex h-8 w-8 items-center justify-center rounded-full bg-orange-50 text-xs font-bold text-orange-700">
                                    {i + 1}
                                </span>
                                {i < stops.length - 1 && (
                                    <span className="absolute top-8 bottom-0 w-px bg-slate-200" />
                                )}
                            </div>
                            <div className="min-w-0 flex-1 pt-1">
                                <p className="text-sm font-semibold text-slate-800">
                                    {stop.routeStop?.name ?? `Stop ${i + 1}`}
                                </p>
                                <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                                    <span>Arrival: +{stop.arrivalOffsetMinutes} min</span>
                                    <span>Departure: +{stop.departureOffsetMinutes} min</span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </section>
            <section className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex items-center gap-2">
                    <Wallet size={17} className="text-slate-400" />
                    <h2 className="text-sm font-semibold text-slate-900">Fare rules</h2>
                </div>
                <div className="mt-4 overflow-x-auto">
                    <table className="w-full min-w-[520px] text-left text-sm">
                        <thead className="text-xs text-slate-400 uppercase">
                            <tr>
                                <th className="pb-2">From index</th>
                                <th className="pb-2">To index</th>
                                <th className="pb-2">Seat category</th>
                                <th className="pb-2 text-right">Fare</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {t.fares.map((fare, i) => (
                                <tr key={fare.id ?? i}>
                                    <td className="py-3">{fare.fromStopIndex + 1}</td>
                                    <td className="py-3">{fare.toStopIndex + 1}</td>
                                    <td className="py-3">{fare.seatType ?? "All seat types"}</td>
                                    <td className="py-3 text-right font-semibold">
                                        {new Intl.NumberFormat("en-CA", {
                                            style: "currency",
                                            currency: fare.currency || "CAD",
                                        }).format(Number(fare.amount))}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {t.fares.length === 0 && (
                        <p className="py-4 text-sm text-slate-500">No fares configured.</p>
                    )}
                </div>
            </section>
        </div>
    );
}
function Metric({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
    return (
        <div className="rounded-lg bg-slate-50 p-4">
            <div className="flex items-center gap-2 text-slate-400">
                {icon}
                <span className="text-xs font-medium">{label}</span>
            </div>
            <p className="mt-2 truncate text-sm font-bold text-slate-900">{value}</p>
        </div>
    );
}
function Info({ label, value }: { label: string; value: string }) {
    return (
        <div className="flex items-start justify-between gap-4">
            <span className="text-slate-500">{label}</span>
            <span className="text-right font-medium text-slate-800">{value}</span>
        </div>
    );
}
