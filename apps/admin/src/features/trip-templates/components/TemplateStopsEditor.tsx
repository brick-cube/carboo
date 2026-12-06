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
                .map((stop, index) => {
                    const current = stops.find((item) => item.routeStopId === stop.id);
                    const pickupLocations = stop.pickupLocations ?? [];
                    const pickupSchedules = pickupLocations.map((location, locationIndex) => {
                        const saved = current?.pickupSchedules.find((item) => item.location === location);
                        const arrival = saved?.arrivalOffsetMinutes ?? index * 60 + locationIndex * 10;
                        return {
                            location,
                            arrivalOffsetMinutes: arrival,
                            departureOffsetMinutes: saved?.departureOffsetMinutes ?? arrival + 5,
                        };
                    });
                    return {
                        routeStopId: stop.id,
                        pickupLocations,
                        pickupSchedules,
                        arrivalOffsetMinutes: pickupSchedules[0]?.arrivalOffsetMinutes ?? current?.arrivalOffsetMinutes ?? index * 60,
                        departureOffsetMinutes: pickupSchedules.at(-1)?.departureOffsetMinutes ?? current?.departureOffsetMinutes ?? index * 60,
                    };
                }),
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
                    pickupSchedules: (stop.pickupLocations ?? []).map((location, locationIndex) => ({
                        location,
                        arrivalOffsetMinutes: index * 60 + locationIndex * 10,
                        departureOffsetMinutes: index * 60 + locationIndex * 10 + 5,
                    })),
                    arrivalOffsetMinutes: index * 60,
                    departureOffsetMinutes: index * 60,
                };
                const pickupSchedules = (stop.pickupLocations ?? []).map((location, locationIndex) => {
                    const existing = value.pickupSchedules?.find((schedule) => schedule.location === location);
                    const arrivalOffsetMinutes = existing?.arrivalOffsetMinutes ?? index * 60 + locationIndex * 10;
                    return {
                        location,
                        arrivalOffsetMinutes,
                        departureOffsetMinutes: existing?.departureOffsetMinutes ?? arrivalOffsetMinutes + 5,
                    };
                });
                const savePickupSchedules = (next: typeof pickupSchedules) =>
                    set({
                        pickupSchedules: next,
                        arrivalOffsetMinutes: next[0]?.arrivalOffsetMinutes ?? value.arrivalOffsetMinutes,
                        departureOffsetMinutes: next.at(-1)?.departureOffsetMinutes ?? value.departureOffsetMinutes,
                    });
                const currentIndex = stops.findIndex((s) => s.routeStopId === stop.id);
                const set = (patch: Partial<TemplateStopInput>) => {
                    if (currentIndex < 0) onChange([...stops, { ...value, ...patch }]);
                    else update(currentIndex, patch);
                };
                return (
                    <div
                        key={stop.id}
                        className="grid gap-3 rounded-lg border border-slate-200 p-3"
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
                        {pickupSchedules.length ? (
                            <div className="space-y-2 border-t border-slate-100 pt-3">
                                <p className="text-[11px] font-semibold text-slate-600">
                                    Pickup location schedule · minutes from trip departure
                                </p>
                                {pickupSchedules.map((schedule, locationIndex) => (
                                    <div
                                        key={`${stop.id}-${schedule.location}`}
                                        className="grid gap-3 rounded-lg bg-slate-50 p-2.5 sm:grid-cols-[minmax(0,1fr)_140px_140px] sm:items-center"
                                    >
                                        <p className="truncate text-xs font-medium text-slate-700">
                                            {schedule.location}
                                        </p>
                                        <OffsetField
                                            label="Arrival offset (min)"
                                            value={schedule.arrivalOffsetMinutes}
                                            disabled={index === 0 && locationIndex === 0}
                                            onChange={(arrivalOffsetMinutes) =>
                                                savePickupSchedules(pickupSchedules.map((item, i) =>
                                                    i === locationIndex
                                                        ? { ...item, arrivalOffsetMinutes }
                                                        : item,
                                                ))
                                            }
                                        />
                                        <OffsetField
                                            label="Departure offset (min)"
                                            value={schedule.departureOffsetMinutes}
                                            onChange={(departureOffsetMinutes) =>
                                                savePickupSchedules(pickupSchedules.map((item, i) =>
                                                    i === locationIndex
                                                        ? { ...item, departureOffsetMinutes }
                                                        : item,
                                                ))
                                            }
                                        />
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="grid gap-3 sm:grid-cols-2">
                                <OffsetField
                                    label="Arrival offset (min)"
                                    value={value.arrivalOffsetMinutes}
                                    disabled={index === 0}
                                    onChange={(arrivalOffsetMinutes) => set({ arrivalOffsetMinutes })}
                                />
                                <OffsetField
                                    label="Departure offset (min)"
                                    value={value.departureOffsetMinutes}
                                    onChange={(departureOffsetMinutes) => set({ departureOffsetMinutes })}
                                />
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
    );
}
function OffsetField({
    label,
    value,
    disabled = false,
    onChange,
}: {
    label: string;
    value: number;
    disabled?: boolean;
    onChange: (value: number) => void;
}) {
    return (
        <label className="space-y-1">
            <span className="flex items-center gap-1 text-[11px] font-medium text-slate-500">
                <Clock3 size={12} /> {label}
            </span>
            <input
                type="number"
                min={0}
                value={value}
                disabled={disabled}
                onChange={(event) => onChange(Number(event.target.value))}
                className={inputClass}
            />
        </label>
    );
}
const inputClass =
    "w-full rounded-lg border border-slate-200 px-2.5 py-2 text-sm outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 disabled:bg-slate-50 disabled:text-slate-400";
