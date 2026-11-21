import type { TripStatus } from "./types/trip.types";
export const tripStatuses: TripStatus[] = [
    "DRAFT",
    "SCHEDULED",
    "BOARDING",
    "IN_PROGRESS",
    "COMPLETED",
    "CANCELLED",
];
export function formatDateTime(value?: string | null, timeZone = "America/Toronto") {
    if (!value) return "—";
    const date = new Date(value);
    return Number.isNaN(date.getTime())
        ? "—"
        : new Intl.DateTimeFormat("en-CA", {
              dateStyle: "medium",
              timeStyle: "short",
              timeZone,
          }).format(date);
}

export function formatDateTimeLocalInput(value: string, timeZone: string) {
    const parts = Object.fromEntries(
        new Intl.DateTimeFormat("en-CA", {
            timeZone,
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
            hourCycle: "h23",
        })
            .formatToParts(new Date(value))
            .map((part) => [part.type, part.value]),
    );
    return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

export function localDateTimeToUtc(value: string, timeZone: string) {
    const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
    if (!match) throw new Error("Enter a valid departure and arrival date and time.");
    const [, year, month, day, hour, minute] = match;
    const target = Date.UTC(
        Number(year),
        Number(month) - 1,
        Number(day),
        Number(hour),
        Number(minute),
    );
    let guess = target;
    const formatter = new Intl.DateTimeFormat("en-CA", {
        timeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23",
    });
    for (let attempt = 0; attempt < 4; attempt += 1) {
        const parts = Object.fromEntries(
            formatter.formatToParts(new Date(guess)).map((part) => [part.type, part.value]),
        );
        const represented = Date.UTC(
            Number(parts.year),
            Number(parts.month) - 1,
            Number(parts.day),
            Number(parts.hour),
            Number(parts.minute),
            Number(parts.second),
        );
        guess += target - represented;
    }
    const result = new Date(guess);
    const parts = Object.fromEntries(
        formatter.formatToParts(result).map((part) => [part.type, part.value]),
    );
    if (
        Number(parts.year) !== Number(year) ||
        Number(parts.month) !== Number(month) ||
        Number(parts.day) !== Number(day) ||
        Number(parts.hour) !== Number(hour) ||
        Number(parts.minute) !== Number(minute)
    ) {
        throw new Error(
            `That local time does not exist in ${timeZone}, likely because of a daylight-saving clock change.`,
        );
    }
    return result;
}
export function statusClass(status: TripStatus) {
    const styles: Record<TripStatus, string> = {
        DRAFT: "bg-slate-100 text-slate-700",
        SCHEDULED: "bg-blue-50 text-blue-700",
        BOARDING: "bg-amber-50 text-amber-700",
        IN_PROGRESS: "bg-violet-50 text-violet-700",
        COMPLETED: "bg-emerald-50 text-emerald-700",
        CANCELLED: "bg-rose-50 text-rose-700",
    };
    return styles[status];
}
export function allowedNextStatuses(status: TripStatus): TripStatus[] {
    const map: Record<TripStatus, TripStatus[]> = {
        DRAFT: ["SCHEDULED", "CANCELLED"],
        SCHEDULED: ["BOARDING", "CANCELLED"],
        BOARDING: ["IN_PROGRESS", "CANCELLED"],
        IN_PROGRESS: ["COMPLETED"],
        COMPLETED: [],
        CANCELLED: [],
    };
    return map[status];
}
