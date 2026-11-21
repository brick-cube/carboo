import type { TripTemplateStatus } from "../types/trip-template.types";
export function TemplateStatusBadge({ status }: { status: TripTemplateStatus }) {
    const styles: Record<TripTemplateStatus, string> = {
        ACTIVE: "bg-emerald-50 text-emerald-700",
        PAUSED: "bg-amber-50 text-amber-700",
        ARCHIVED: "bg-slate-100 text-slate-600",
    };
    const labels: Record<TripTemplateStatus, string> = {
        ACTIVE: "Active",
        PAUSED: "Paused",
        ARCHIVED: "Archived",
    };
    return (
        <span
            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${styles[status]}`}
        >
            {labels[status]}
        </span>
    );
}
