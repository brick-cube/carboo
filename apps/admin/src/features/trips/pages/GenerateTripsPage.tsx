import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, CalendarRange, CheckCircle2 } from "lucide-react";
import { useTripTemplatesForGeneration, useGenerateTrips } from "../hooks/useTrips";

function todayInCanada() {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Toronto",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).formatToParts(new Date());
    const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    return `${values.year}-${values.month}-${values.day}`;
}

function addOneMonth(date: string) {
    const value = new Date(`${date}T12:00:00Z`);
    const targetMonth = value.getUTCMonth() + 1;
    const targetYear = value.getUTCFullYear() + Math.floor(targetMonth / 12);
    const normalizedMonth = targetMonth % 12;
    const lastDay = new Date(Date.UTC(targetYear, normalizedMonth + 1, 0)).getUTCDate();
    value.setUTCFullYear(targetYear, normalizedMonth, Math.min(value.getUTCDate(), lastDay));
    return value.toISOString().slice(0, 10);
}

function daysInclusive(fromDate: string, toDate: string) {
    if (!fromDate || !toDate) return 0;
    return (
        Math.floor(
            (Date.parse(`${toDate}T00:00:00Z`) - Date.parse(`${fromDate}T00:00:00Z`)) / 86_400_000,
        ) + 1
    );
}

function getErrorMessage(error: any) {
    const data = error?.response?.data;
    return (
        data?.error?.message ??
        data?.message ??
        error?.message ??
        "Trip generation failed. Please try again."
    );
}

export default function GenerateTripsPage() {
    const [searchParams] = useSearchParams();
    const [templateId, setTemplateId] = useState(searchParams.get("templateId") ?? "");
    const [fromDate, setFromDate] = useState(todayInCanada());
    const [toDate, setToDate] = useState(() => addOneMonth(todayInCanada()));
    const [error, setError] = useState("");
    const [result, setResult] = useState<{ generatedCount: number; skippedCount: number } | null>(
        null,
    );
    const templatesQuery = useTripTemplatesForGeneration();
    const mutation = useGenerateTrips();
    const rangeTooLarge = daysInclusive(fromDate, toDate) > 90;

    async function submit(event: React.FormEvent) {
        event.preventDefault();
        setError("");
        setResult(null);
        if (rangeTooLarge) {
            setError("Choose a date range of 90 days or less.");
            return;
        }
        try {
            const response = await mutation.mutateAsync({
                templateId,
                payload: { fromDate, toDate },
            });
            setResult({
                generatedCount: response?.generatedCount ?? response?.generated?.length ?? 0,
                skippedCount: response?.skippedCount ?? response?.skippedDates?.length ?? 0,
            });
        } catch (requestError) {
            setError(getErrorMessage(requestError));
        }
    }

    const templates = templatesQuery.data ?? [];

    return (
        <div className="mx-auto max-w-3xl space-y-6">
            <Link
                to="/trips"
                className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500"
            >
                <ArrowLeft size={16} /> Back to trips
            </Link>
            <div>
                <p className="text-xs font-bold tracking-[.18em] text-orange-600 uppercase">
                    Schedule generation
                </p>
                <h1 className="mt-1 text-2xl font-bold">Generate trips</h1>
                <p className="mt-1 text-sm text-slate-500">
                    Create dated, bookable departures from a recurring template.
                </p>
            </div>
            <form
                onSubmit={submit}
                className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6"
            >
                <div className="flex items-start gap-3 rounded-xl bg-orange-50 p-4 text-sm text-orange-900">
                    <CalendarRange size={19} className="mt-0.5 shrink-0" />
                    <p>
                        Trips include their own fares and seat inventory. Existing departures are
                        automatically skipped, so you can safely generate the same date range again.
                    </p>
                </div>
                <label className="block space-y-1.5">
                    <span className="text-sm font-semibold text-slate-700">Trip template</span>
                    <select
                        required
                        value={templateId}
                        onChange={(event) => setTemplateId(event.target.value)}
                        className="w-full rounded-xl border border-slate-200 px-3 py-3 text-sm"
                    >
                        <option value="">Choose an active template</option>
                        {templates.map((template) => (
                            <option key={template.id} value={template.id}>
                                {template.name}
                                {template.route?.name ? ` · ${template.route.name}` : ""}
                            </option>
                        ))}
                    </select>
                    {templatesQuery.isError && (
                        <span className="block text-xs text-rose-600">
                            Could not load active templates. Try refreshing the page.
                        </span>
                    )}
                </label>
                <div className="grid gap-4 sm:grid-cols-2">
                    <label className="space-y-1.5">
                        <span className="text-sm font-semibold text-slate-700">Generate from</span>
                        <input
                            required
                            type="date"
                            value={fromDate}
                            onChange={(event) => setFromDate(event.target.value)}
                            className="w-full rounded-xl border border-slate-200 px-3 py-3 text-sm"
                        />
                    </label>
                    <label className="space-y-1.5">
                        <span className="text-sm font-semibold text-slate-700">
                            Generate through
                        </span>
                        <input
                            required
                            type="date"
                            min={fromDate || undefined}
                            value={toDate}
                            onChange={(event) => setToDate(event.target.value)}
                            className="w-full rounded-xl border border-slate-200 px-3 py-3 text-sm"
                        />
                    </label>
                </div>
                <p className={`text-xs ${rangeTooLarge ? "text-rose-600" : "text-slate-500"}`}>
                    {rangeTooLarge
                        ? "The API accepts at most 90 calendar days per request."
                        : `${daysInclusive(fromDate, toDate)} of 90 days selected. The default range ends one month from today. Dates use the template’s local timezone.`}
                </p>
                {error && (
                    <p
                        role="alert"
                        className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"
                    >
                        {error}
                    </p>
                )}
                {result && (
                    <div
                        role="status"
                        className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"
                    >
                        <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
                        <p>
                            Generated {result.generatedCount} trip
                            {result.generatedCount === 1 ? "" : "s"}. {result.skippedCount} date
                            {result.skippedCount === 1 ? " was" : "s were"} skipped because no
                            service was scheduled, a departure already existed, or the vehicle was
                            unavailable.{" "}
                            <Link to="/trips" className="font-semibold underline">
                                View trips
                            </Link>
                        </p>
                    </div>
                )}
                <div className="flex justify-end gap-3">
                    <Link
                        to="/trips"
                        className="rounded-xl border px-4 py-2.5 text-sm font-semibold"
                    >
                        Cancel
                    </Link>
                    <button
                        disabled={
                            !templateId ||
                            !fromDate ||
                            !toDate ||
                            toDate < fromDate ||
                            rangeTooLarge ||
                            mutation.isPending
                        }
                        className="rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-40"
                    >
                        {mutation.isPending ? "Generating…" : "Generate trips"}
                    </button>
                </div>
            </form>
        </div>
    );
}
