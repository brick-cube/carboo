import { useEffect } from "react";
import { Clock3, MapPin } from "lucide-react";
import type { TemplateRoute, TemplateStopInput } from "../types/trip-template.types";

type Props = {
    route?: TemplateRoute;
    stops: TemplateStopInput[];
    onChange: (value: TemplateStopInput[]) => void;
};
export function TemplateStopsEditor({ route, stops, onChange }: Props) {
    useEffect(() => {
        if (!route) return;
        onChange(
            route.stops
                .slice()
                .sort((a, b) => a.stopIndex - b.stopIndex)
                .map((stop, index) => ({
                    routeStopId: stop.id,
                    pickupLocations: stop.pickupLocations ?? [],
                    arrivalOffsetMinutes:
                        index === 0 ? 0 : (stops[index]?.arrivalOffsetMinutes ?? index * 60),
                    departureOffsetMinutes:
                        index === 0 ? 0 : (stops[index]?.departureOffsetMinutes ?? index * 60),
                })),
        );
        // Reset stop references only when the selected route changes.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [route?.id]);

    if (!route)
        return (
            <div className="rounded-lg border border-dashed border-slate-300 p-5 text-center text-sm text-slate-500">
                Choose an active route to configure its stop schedule.
            </div>
        );
    const ordered = route.stops.slice().sort((a, b) => a.stopIndex - b.stopIndex);
    const update = (index: number, patch: Partial<TemplateStopInput>) =>
        onChange(stops.map((stop, i) => (i === index ? { ...stop, ...patch } : stop)));
    return (
        <div className="space-y-3">
            <p className="text-xs text-slate-500">
                Enter elapsed minutes from the scheduled departure. The first stop starts at minute
                0.
            </p>
            {ordered.map((stop, index) => {
                const value = stops.find((s) => s.routeStopId === stop.id) ?? {
                    routeStopId: stop.id,
                    pickupLocations: stop.pickupLocations ?? [],
                    arrivalOffsetMinutes: index * 60,
                    departureOffsetMinutes: index * 60,
                };
                const currentIndex = stops.findIndex((s) => s.routeStopId === stop.id);
                const set = (patch: Partial<TemplateStopInput>) => {
                    if (currentIndex < 0) onChange([...stops, { ...value, ...patch }]);
                    else update(currentIndex, patch);
                };
                return (
                    <div
                        key={stop.id}
                        className="grid gap-3 rounded-lg border border-slate-200 p-3 sm:grid-cols-[minmax(0,1fr)_140px_140px] sm:items-center"
                    >
                        <div className="flex min-w-0 items-start gap-3">
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-orange-50 text-xs font-bold text-orange-700">
                                {index + 1}
                            </span>
                            <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-slate-800">
                                    {stop.name}
                                </p>
                                {stop.pickupLocations?.length > 0 && (
                                    <p className="mt-1 line-clamp-2 text-[10px] text-orange-700">
                                        Pickup options: {stop.pickupLocations.join(" · ")}
                                    </p>
                                )}
                            </div>
                            <MapPin size={15} className="ml-auto shrink-0 text-slate-300" />
                        </div>
                        <label className="space-y-1">
                            <span className="flex items-center gap-1 text-[11px] font-medium text-slate-500">
                                <Clock3 size={12} /> Arrival offset (min)
                            </span>
                            <input
                                type="number"
                                min={0}
                                value={value.arrivalOffsetMinutes}
                                disabled={index === 0}
                                onChange={(e) =>
                                    set({ arrivalOffsetMinutes: Number(e.target.value) })
                                }
                                className={inputClass}
                            />
                        </label>
                        <label className="space-y-1">
                            <span className="flex items-center gap-1 text-[11px] font-medium text-slate-500">
                                <Clock3 size={12} /> Departure offset (min)
                            </span>
                            <input
                                type="number"
                                min={0}
                                value={value.departureOffsetMinutes}
                                onChange={(e) =>
                                    set({ departureOffsetMinutes: Number(e.target.value) })
                                }
                                className={inputClass}
                            />
                        </label>
                    </div>
                );
            })}
        </div>
    );
}
const inputClass =
    "w-full rounded-lg border border-slate-200 px-2.5 py-2 text-sm outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 disabled:bg-slate-50 disabled:text-slate-400";
