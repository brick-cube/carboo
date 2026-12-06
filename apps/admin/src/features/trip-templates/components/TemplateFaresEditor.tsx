import { useEffect } from "react";
import { Plus, Trash2 } from "lucide-react";
import type {
    TemplateFareInput,
    TemplateRoute,
    TemplateSeatType,
} from "../types/trip-template.types";

type Props = {
    route?: TemplateRoute;
    fares: TemplateFareInput[];
    onChange: (value: TemplateFareInput[]) => void;
};
const seatTypes: Array<{ value: TemplateSeatType | ""; label: string }> = [
    { value: "", label: "All seat types" },
    { value: "REGULAR", label: "Regular" },
    { value: "PREMIUM", label: "Premium" },
    { value: "SLEEPER", label: "Sleeper" },
    { value: "RECLINER", label: "Recliner" },
];
export function TemplateFaresEditor({ route, fares, onChange }: Props) {
    const stops = route?.stops.slice().sort((a, b) => a.stopIndex - b.stopIndex) ?? [];
    useEffect(() => {
        if (stops.length < 2) return;
        const validFares = fares.filter(
            (fare) =>
                fare.fromStopIndex >= 0 &&
                fare.fromStopIndex < fare.toStopIndex &&
                fare.toStopIndex < stops.length,
        );
        const additions: TemplateFareInput[] = [];
        for (let fromStopIndex = 0; fromStopIndex < stops.length - 1; fromStopIndex += 1) {
            for (let toStopIndex = fromStopIndex + 1; toStopIndex < stops.length; toStopIndex += 1) {
                if (!validFares.some((fare) =>
                    fare.fromStopIndex === fromStopIndex &&
                    fare.toStopIndex === toStopIndex &&
                    !fare.seatType,
                )) {
                    additions.push({ fromStopIndex, toStopIndex, amount: 25, currency: "CAD" });
                }
            }
        }
        if (validFares.length !== fares.length || additions.length) {
            onChange([...validFares, ...additions]);
        }
    }, [fares, onChange, stops.length]);

    const add = () => {
        if (stops.length < 2) return;
        onChange([
            ...fares,
            {
                fromStopIndex: 0,
                toStopIndex: 1,
                amount: 25,
                currency: "CAD",
                seatType: "REGULAR",
            },
        ]);
    };
    const update = (index: number, patch: Partial<TemplateFareInput>) =>
        onChange(fares.map((fare, i) => (i === index ? { ...fare, ...patch } : fare)));
    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
                <p className="text-xs text-slate-500">
                    An all-seat default fare is created for every forward stop pair. Add optional seat-specific rates when needed.
                </p>
                <button
                    type="button"
                    disabled={stops.length < 2}
                    onClick={add}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                    <Plus size={14} /> Add seat-specific rate
                </button>
            </div>
            {fares.length === 0 && (
                <div className="rounded-lg border border-dashed border-slate-300 p-5 text-center text-sm text-slate-500">
                    No fares configured yet. Add at least one fare for this template.
                </div>
            )}
            {fares.map((fare, index) => (
                <div
                    key={index}
                    className="grid gap-3 rounded-lg border border-slate-200 p-3 md:grid-cols-[1fr_1fr_130px_100px_150px_36px] md:items-end"
                >
                    <Field label="From stop">
                        <select
                            value={fare.fromStopIndex}
                            disabled={!fare.seatType}
                            onChange={(e) =>
                                update(index, { fromStopIndex: Number(e.target.value) })
                            }
                            className={inputClass}
                        >
                            {stops.map((s, i) => (
                                <option key={s.id} value={i}>
                                    {i + 1}. {s.name}
                                </option>
                            ))}
                        </select>
                    </Field>
                    <Field label="To stop">
                        <select
                            value={fare.toStopIndex}
                            disabled={!fare.seatType}
                            onChange={(e) => update(index, { toStopIndex: Number(e.target.value) })}
                            className={inputClass}
                        >
                            {stops.map((s, i) => (
                                <option key={s.id} value={i} disabled={i <= fare.fromStopIndex}>
                                    {i + 1}. {s.name}
                                </option>
                            ))}
                        </select>
                    </Field>
                    <Field label="Fare (CAD)">
                        <input
                            type="number"
                            min="0.01"
                            step="0.01"
                            value={fare.amount || ""}
                            onChange={(e) => update(index, { amount: Number(e.target.value) })}
                            placeholder="45.00"
                            className={inputClass}
                        />
                    </Field>
                    <Field label="Currency">
                        <input
                            value={fare.currency}
                            maxLength={3}
                            onChange={(e) =>
                                update(index, { currency: e.target.value.toUpperCase() })
                            }
                            className={inputClass}
                        />
                    </Field>
                    <Field label="Seat category">
                        <select
                            value={fare.seatType ?? ""}
                            disabled={!fare.seatType}
                            onChange={(e) =>
                                update(index, {
                                    seatType: (e.target.value || undefined) as
                                        TemplateSeatType | undefined,
                                })
                            }
                            className={inputClass}
                        >
                            {seatTypes.map((t) => (
                                <option key={t.value} value={t.value} disabled={Boolean(fare.seatType && !t.value)}>
                                    {t.label}
                                </option>
                            ))}
                        </select>
                    </Field>
                    <button
                        type="button"
                        title="Remove fare"
                        disabled={!fare.seatType}
                        onClick={() => onChange(fares.filter((_, i) => i !== index))}
                        className="flex h-10 items-center justify-center rounded-lg text-rose-500 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-30"
                    >
                        <Trash2 size={16} />
                    </button>
                </div>
            ))}
        </div>
    );
}
function Field({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <label className="block min-w-0 space-y-1">
            <span className="text-[11px] font-medium text-slate-500">{label}</span>
            {children}
        </label>
    );
}
const inputClass =
    "w-full min-w-0 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100";
