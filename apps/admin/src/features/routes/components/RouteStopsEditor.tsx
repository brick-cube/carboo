import { ArrowDown, ArrowUp, MapPin, Plus, Trash2 } from "lucide-react";
import type { RouteStopInput } from "../types/route.types";

type Props = { stops: RouteStopInput[]; onChange: (stops: RouteStopInput[]) => void };

const emptyStop = (): RouteStopInput => ({ name: "", description: "", pickupLocations: [] });

export function RouteStopsEditor({ stops, onChange }: Props) {
    const update = (index: number, patch: Partial<RouteStopInput>) =>
        onChange(stops.map((stop, i) => (i === index ? { ...stop, ...patch } : stop)));
    const move = (index: number, direction: -1 | 1) => {
        const target = index + direction;
        if (target < 0 || target >= stops.length) return;
        const next = [...stops];
        [next[index], next[target]] = [next[target], next[index]];
        onChange(next);
    };
    return (
        <section className="space-y-4">
            <div className="flex items-center justify-between gap-3">
                <div>
                    <h3 className="text-sm font-semibold text-slate-900">Route stops</h3>
                    <p className="mt-1 text-xs text-slate-500">
                        The order below defines the journey sequence. At least two stops are
                        required.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => onChange([...stops, emptyStop()])}
                    className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-700"
                >
                    <Plus size={16} /> Add stop
                </button>
            </div>
            <div className="space-y-3">
                {stops.map((stop, index) => (
                    <div key={index} className="rounded-xl border border-slate-200 bg-white p-4">
                        <div className="mb-3 flex items-center justify-between">
                            <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-orange-50 text-xs text-orange-700">
                                    {index + 1}
                                </span>
                                <MapPin size={15} className="text-slate-400" /> Stop {index + 1}
                            </div>
                            <div className="flex items-center gap-1">
                                <button
                                    type="button"
                                    title="Move up"
                                    disabled={index === 0}
                                    onClick={() => move(index, -1)}
                                    className="rounded-md p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                                >
                                    <ArrowUp size={16} />
                                </button>
                                <button
                                    type="button"
                                    title="Move down"
                                    disabled={index === stops.length - 1}
                                    onClick={() => move(index, 1)}
                                    className="rounded-md p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                                >
                                    <ArrowDown size={16} />
                                </button>
                                <button
                                    type="button"
                                    title="Remove stop"
                                    disabled={stops.length <= 2}
                                    onClick={() => onChange(stops.filter((_, i) => i !== index))}
                                    className="rounded-md p-2 text-rose-500 hover:bg-rose-50 disabled:opacity-30"
                                >
                                    <Trash2 size={16} />
                                </button>
                            </div>
                        </div>
                        <div className="grid gap-3 md:grid-cols-2">
                            <Field label="Stop name *">
                                <input
                                    value={stop.name}
                                    onChange={(e) => update(index, { name: e.target.value })}
                                    placeholder="e.g. Toronto"
                                    className={inputClass}
                                />
                            </Field>
                            <Field label="Latitude">
                                <input
                                    type="number"
                                    step="any"
                                    value={stop.latitude ?? ""}
                                    onChange={(e) =>
                                        update(index, {
                                            latitude:
                                                e.target.value === ""
                                                    ? null
                                                    : Number(e.target.value),
                                        })
                                    }
                                    placeholder="43.6532"
                                    className={inputClass}
                                />
                            </Field>
                            <Field label="Longitude">
                                <input
                                    type="number"
                                    step="any"
                                    value={stop.longitude ?? ""}
                                    onChange={(e) =>
                                        update(index, {
                                            longitude:
                                                e.target.value === ""
                                                    ? null
                                                    : Number(e.target.value),
                                        })
                                    }
                                    placeholder="-79.3832"
                                    className={inputClass}
                                />
                            </Field>
                            <div className="md:col-span-2">
                                <Field label="Description (optional)">
                                    <input
                                        value={stop.description ?? ""}
                                        onChange={(e) =>
                                            update(index, { description: e.target.value })
                                        }
                                        placeholder="Pickup point details or landmark"
                                        className={inputClass}
                                    />
                                </Field>
                            </div>
                            <div className="md:col-span-2">
                                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                                    <div>
                                        <p className="text-xs font-semibold text-slate-700">Pickup locations</p>
                                        <p className="mt-1 text-[11px] text-slate-500">Add recognizable meeting points in this city, such as an airport or bus terminal.</p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => update(index, { pickupLocations: [...(stop.pickupLocations ?? []), ""] })}
                                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-orange-300 hover:text-orange-700"
                                    >
                                        <Plus size={14} /> Add location
                                    </button>
                                </div>
                                {(stop.pickupLocations ?? []).length > 0 && (
                                    <div className="space-y-2">
                                        {stop.pickupLocations.map((location, locationIndex) => (
                                            <div key={locationIndex} className="flex items-center gap-2">
                                                <input
                                                    value={location}
                                                    onChange={(event) => {
                                                        const pickupLocations = [...(stop.pickupLocations ?? [])];
                                                        pickupLocations[locationIndex] = event.target.value;
                                                        update(index, { pickupLocations });
                                                    }}
                                                    placeholder="e.g. Toronto Pearson Airport — Terminal 1"
                                                    className={inputClass}
                                                />
                                                <button
                                                    type="button"
                                                    title="Remove pickup location"
                                                    onClick={() => update(index, { pickupLocations: (stop.pickupLocations ?? []).filter((_, i) => i !== locationIndex) })}
                                                    className="rounded-md p-2 text-rose-500 hover:bg-rose-50"
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </section>
    );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-600">{label}</span>
            {children}
        </label>
    );
}
const inputClass =
    "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-orange-400 focus:ring-2 focus:ring-orange-100";
