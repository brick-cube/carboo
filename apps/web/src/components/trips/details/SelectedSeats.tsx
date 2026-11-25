import type { Seat } from "./trip-detail.types";
import { formatSeatType } from "./trip-detail.types";
type Props = { seats: Seat[]; selectedIds: string[]; passengerCount: number };
export default function SelectedSeats({ seats, selectedIds, passengerCount }: Props) {
    const chosen = seats.filter((s) => selectedIds.includes(s.id));
    return (
        <section className="surface rounded-2xl px-4 py-3.5">
            <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-bold">Your selected seats</h2>
                <span className="text-muted text-[10px]">
                    {chosen.length} of {passengerCount}
                </span>
            </div>
            {chosen.length ? (
                <div className="flex flex-wrap gap-2">
                    {chosen.map((s) => (
                        <span
                            key={s.id}
                            className="border-primary/20 bg-primary/10 text-primary rounded-lg border px-2.5 py-1.5 text-[10px] font-semibold"
                        >
                            Seat {s.seatNumber} · {formatSeatType(s.seatType)}
                        </span>
                    ))}
                </div>
            ) : (
                <p className="text-muted text-[10px]">No seats selected yet.</p>
            )}
        </section>
    );
}
