import type { RecurrenceType, TripTemplateRecord, Weekday } from "../types/trip-template.types";

export const WEEKDAYS: Array<{ value: Weekday; label: string; short: string }> = [
    { value: 0, label: "Sunday", short: "Sun" },
    { value: 1, label: "Monday", short: "Mon" },
    { value: 2, label: "Tuesday", short: "Tue" },
    { value: 3, label: "Wednesday", short: "Wed" },
    { value: 4, label: "Thursday", short: "Thu" },
    { value: 5, label: "Friday", short: "Fri" },
    { value: 6, label: "Saturday", short: "Sat" },
];

export const CANADA_TIMEZONES = [
    { value: "America/St_Johns", label: "Newfoundland Time" },
    { value: "America/Halifax", label: "Atlantic Time" },
    { value: "America/Toronto", label: "Eastern Time (Toronto / Ottawa / Montréal)" },
    { value: "America/Winnipeg", label: "Central Time (Winnipeg)" },
    { value: "America/Edmonton", label: "Mountain Time (Calgary / Edmonton)" },
    { value: "America/Vancouver", label: "Pacific Time (Vancouver)" },
];

export function recurrenceLabel(type: RecurrenceType, weekdays: number[]) {
    if (type === "DAILY") return "Every day";
    const days = WEEKDAYS.filter((day) => weekdays.includes(day.value))
        .map((day) => day.short)
        .join(", ");
    return type === "WEEKLY"
        ? `Weekly${days ? ` · ${days}` : ""}`
        : `Custom${days ? ` · ${days}` : ""}`;
}
export function formatTemplateDate(value?: string | null) {
    if (!value) return "No end date";
    const date = new Date(`${value.slice(0, 10)}T12:00:00`);
    return Number.isNaN(date.getTime())
        ? value
        : new Intl.DateTimeFormat("en-CA", {
              year: "numeric",
              month: "short",
              day: "numeric",
          }).format(date);
}
export function templateRouteName(template: TripTemplateRecord) {
    return template.route?.name ?? "Route not loaded";
}
