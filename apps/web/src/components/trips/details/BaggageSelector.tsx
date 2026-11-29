import { Luggage, Minus, Plus } from "lucide-react";
import type { BaggageOption } from "./trip-detail.types";
import { formatCad } from "@/lib/currency";

type Props = {
    options: BaggageOption[];
    quantities: Record<string, number>;
    passengerCount: number;
    loading: boolean;
    error?: string;
    disabled?: boolean;
    onQuantityChange: (id: string, quantity: number) => void;
};

const money = (value: number | string) => formatCad(value);

export default function BaggageSelector({
    options,
    quantities,
    passengerCount,
    loading,
    error,
    disabled = false,
    onQuantityChange,
}: Props) {
    const paidOptions = options.filter((option) => Number(option.price) > 0);

    return (
        <section className="surface rounded-2xl p-4">
            <div className="mb-3 flex items-start gap-2.5">
                <span className="bg-primary/10 text-primary flex size-8 shrink-0 items-center justify-center rounded-lg">
                    <Luggage size={16} />
                </span>
                <div>
                    <h2 className="text-sm font-bold">Baggage allowance</h2>
                    <p className="text-muted mt-0.5 text-[12px]">
                        10 kg included per traveller · {passengerCount * 10} kg total
                    </p>
                </div>
            </div>
            {loading ? (
                <p className="text-muted bg-surface-light rounded-lg px-3 py-3 text-[10px]">
                    Loading baggage options…
                </p>
            ) : error ? (
                <p role="status" className="bg-surface-light text-muted rounded-lg px-3 py-3 text-[10px]">
                    Baggage options are temporarily unavailable. You can continue with the included allowance.
                </p>
            ) : paidOptions.length === 0 ? (
                <p className="text-muted bg-surface-light rounded-lg px-3 py-3 text-[10px]">
                    The included 10 kg per traveller is all you need for this trip.
                </p>
            ) : (
                <div className="space-y-2">
                    {paidOptions.map((option) => {
                        const quantity = quantities[option.id] ?? 0;
                        return (
                            <div key={option.id} className="border-border bg-background flex items-center justify-between gap-3 rounded-xl border px-3 py-2">
                                <span className="min-w-0">
                                    <b className="block text-[13px]">Additional {Number(option.weightKg)} kg</b>
                                    <span className="text-muted block text-[11px]">{money(option.price)} each</span>
                                </span>
                                <div className="flex shrink-0 items-center gap-2">
                                    <button
                                        type="button"
                                        aria-label={`Remove one ${Number(option.weightKg)} kg baggage add-on`}
                                        disabled={disabled || quantity === 0}
                                        onClick={() => onQuantityChange(option.id, Math.max(0, quantity - 1))}
                                        className="border-border text-foreground grid size-7 place-items-center rounded-lg border disabled:opacity-40"
                                    ><Minus size={13} /></button>
                                    <span aria-live="polite" className="w-4 text-center text-xs font-semibold">{quantity}</span>
                                    <button
                                        type="button"
                                        aria-label={`Add one ${Number(option.weightKg)} kg baggage add-on`}
                                        disabled={disabled || quantity >= 50}
                                        onClick={() => onQuantityChange(option.id, Math.min(50, quantity + 1))}
                                        className="border-border text-foreground grid size-7 place-items-center rounded-lg border disabled:opacity-40"
                                    ><Plus size={13} /></button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </section>
    );
}
