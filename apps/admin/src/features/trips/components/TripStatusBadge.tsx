import type { TripStatus } from "../types/trip.types";
import { statusClass } from "../utils";
export default function TripStatusBadge({ status }: { status: TripStatus }) {
    return (
        <span
            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass(status)}`}
        >
            {status.replaceAll("_", " ")}
        </span>
    );
}
