import { Minus, Plus, Users } from "lucide-react";

type Props = { count: number; max: number; disabled?: boolean; onChange: (count: number) => void };

export default function PassengerSelector({ count, max, disabled = false, onChange }: Props) {
    return (
        <section className="surface rounded-2xl px-4 py-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <div className="flex items-center gap-2">
                        <Users size={15} className="text-primary" />
                        <h2 className="text-sm font-bold">Passengers</h2>
                    </div>
                    <p className="text-muted mt-0.5 text-[10px]">
                        Choose the number of travellers.
                    </p>
                </div>
                <div className="border-border flex items-center gap-3 rounded-xl border p-1.5">
                    <button
                        type="button"
                        disabled={disabled || count <= 1}
                        onClick={() => onChange(count - 1)}
                        className="border-border hover:bg-muted flex size-8 items-center justify-center rounded-lg border disabled:opacity-30"
                        aria-label="Decrease passengers"
                    >
                        <Minus size={14} />
                    </button>
                    <span className="min-w-6 text-center text-sm font-bold tabular-nums">
                        {count}
                    </span>
                    <button
                        type="button"
                        disabled={disabled || count >= max}
                        onClick={() => onChange(count + 1)}
                        className="bg-primary text-primary-foreground flex size-8 items-center justify-center rounded-lg hover:opacity-90 disabled:opacity-30"
                        aria-label="Increase passengers"
                    >
                        <Plus size={14} />
                    </button>
                </div>
            </div>
            {max === 0 && (
                <p className="text-destructive mt-3 text-xs">
                    No seats are currently available for this journey.
                </p>
            )}
        </section>
    );
}
