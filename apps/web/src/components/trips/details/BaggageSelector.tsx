import { Luggage } from "lucide-react";
import type { BaggageOption } from "./trip-detail.types";

type Props = {
    options: BaggageOption[];
    selectedId: string;
    loading: boolean;
    error?: string;
    disabled?: boolean;
    onChange: (id: string) => void;
};

const money = (value: number | string) =>
    new Intl.NumberFormat("en-CA", {
        style: "currency",
        currency: "CAD",
        maximumFractionDigits: 2,
    }).format(Number(value));

export default function BaggageSelector({
    options,
    selectedId,
    loading,
    error,
    disabled = false,
    onChange,
}: Props) {
    return (
        <section className="surface rounded-2xl p-4">
            <div className="mb-3 flex items-start gap-2.5">
                <span className="bg-primary/10 text-primary flex size-8 shrink-0 items-center justify-center rounded-lg">
                    <Luggage size={16} />
                </span>
                <div>
                    <h2 className="text-sm font-bold">Baggage allowance</h2>
                    <p className="text-muted mt-0.5 text-[10px]">
                        Choose one allowance per passenger.
                    </p>
                </div>
            </div>
            {loading ? (
                <p className="text-muted bg-surface-light rounded-lg px-3 py-3 text-[10px]">
                    Loading baggage options…
                </p>
            ) : error ? (
                <p
                    role="status"
                    className="bg-surface-light text-muted rounded-lg px-3 py-3 text-[10px]"
                >
                    Baggage options are temporarily unavailable. You can continue without an add-on.
                </p>
            ) : options.length === 0 ? (
                <p className="text-muted bg-surface-light rounded-lg px-3 py-3 text-[10px]">
                    No baggage add-ons are currently configured.
                </p>
            ) : (
                <div role="radiogroup" aria-label="Baggage allowance" className="space-y-2">
                    {options.map((option) => {
                        const selected = option.id === selectedId;
                        const free = Number(option.price) === 0;
                        return (
                            <label
                                key={option.id}
                                className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border px-3 py-2.5 transition ${selected ? "border-primary/60 bg-primary/5" : "border-border bg-background hover:border-primary/35"} ${disabled ? "cursor-not-allowed opacity-60" : ""}`}
                            >
                                <span className="flex min-w-0 items-center gap-2.5">
                                    <input
                                        type="radio"
                                        name="baggage-option"
                                        value={option.id}
                                        checked={selected}
                                        disabled={disabled}
                                        onChange={() => onChange(option.id)}
                                        className="accent-primary"
                                    />
                                    <span className="min-w-0">
                                        <b className="block text-[11px]">
                                            Up to {Number(option.weightKg)} kg
                                        </b>
                                        <span className="text-muted block text-[9px]">
                                            For each traveller
                                        </span>
                                    </span>
                                </span>
                                <b
                                    className={`shrink-0 text-xs ${free ? "text-emerald-400" : "text-foreground"}`}
                                >
                                    {free ? "Included" : money(option.price)}
                                </b>
                            </label>
                        );
                    })}
                </div>
            )}
        </section>
    );
}
