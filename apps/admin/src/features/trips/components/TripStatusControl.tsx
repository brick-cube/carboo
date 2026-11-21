import { useState } from "react";
import { useChangeTripStatus } from "../hooks/useTrips";
import { allowedNextStatuses } from "../utils";
import type { Trip, TripStatus } from "../types/trip.types";
export default function TripStatusControl({ trip }: { trip: Trip }) {
    const [next, setNext] = useState<TripStatus>(
        allowedNextStatuses(trip.status)[0] ?? trip.status,
    );
    const mutation = useChangeTripStatus();
    const options = allowedNextStatuses(trip.status);
    if (!options.length)
        return <p className="text-sm text-slate-500">This trip is in a final status.</p>;
    return (
        <div className="flex flex-wrap items-center gap-2">
            <select
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                value={next}
                onChange={(e) => setNext(e.target.value as TripStatus)}
            >
                {options.map((s) => (
                    <option key={s} value={s}>
                        {s.replaceAll("_", " ")}
                    </option>
                ))}
            </select>
            <button
                disabled={mutation.isPending}
                onClick={() => mutation.mutate({ id: trip.id, status: next })}
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
                {mutation.isPending ? "Updating…" : "Update status"}
            </button>
            {mutation.isError && (
                <span className="text-xs text-rose-600">
                    Could not update status. Check the API response.
                </span>
            )}
        </div>
    );
}
