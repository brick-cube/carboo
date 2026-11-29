import { useEffect, useState } from "react";
import { ArrowLeft, LoaderCircle, Save } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { RouteStopsEditor } from "./RouteStopsEditor";
import type { RoutePayload, RouteRecord, RouteStopInput } from "../types/route.types";
import { normalizeStop } from "../utils/route.utils";

type Props = {
    initialRoute?: RouteRecord;
    onSubmit: (payload: RoutePayload) => Promise<unknown>;
    isSaving: boolean;
    submitLabel: string;
};
export function RouteForm({ initialRoute, onSubmit, isSaving, submitLabel }: Props) {
    const navigate = useNavigate();
    const [name, setName] = useState(initialRoute?.name ?? "");
    const [description, setDescription] = useState(initialRoute?.description ?? "");
    const [stops, setStops] = useState<RouteStopInput[]>(
        initialRoute?.stops?.map((s) => ({
            name: s.name,
            latitude: s.latitude,
            longitude: s.longitude,
            description: s.description ?? "",
            pickupLocations: s.pickupLocations ?? [],
        })) ?? [
            { name: "", pickupLocations: [] },
            { name: "", pickupLocations: [] },
        ],
    );
    const [error, setError] = useState("");
    useEffect(() => {
        if (!initialRoute) return;
        setName(initialRoute.name);
        setDescription(initialRoute.description ?? "");
        setStops(
            initialRoute.stops.map((s) => ({
                name: s.name,
                latitude: s.latitude,
                longitude: s.longitude,
                description: s.description ?? "",
                pickupLocations: s.pickupLocations ?? [],
            })),
        );
    }, [initialRoute]);
    async function submit(e: React.FormEvent) {
        e.preventDefault();
        setError("");
        if (!name.trim()) return setError("Enter a route name.");
        if (stops.length < 2) return setError("A route must have at least two stops.");
        if (stops.some((s) => !s.name.trim()))
            return setError("Every stop needs a name.");
        if (
            stops.some(
                (s) => s.latitude != null && (Number(s.latitude) < -90 || Number(s.latitude) > 90),
            )
        )
            return setError("Latitude must be between -90 and 90.");
        if (
            stops.some(
                (s) =>
                    s.longitude != null &&
                    (Number(s.longitude) < -180 || Number(s.longitude) > 180),
            )
        )
            return setError("Longitude must be between -180 and 180.");
        try {
            const payload: RoutePayload = {
                name: name.trim(),
                description: description.trim(),
                stops: stops.map(normalizeStop),
            };
            await onSubmit(payload);
            navigate("/routes");
        } catch (err: any) {
            setError(
                err?.response?.data?.message ??
                    err?.message ??
                    "Unable to save route. Please try again.",
            );
        }
    }
    return (
        <form onSubmit={submit} className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <Link
                    to="/routes"
                    className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900"
                >
                    <ArrowLeft size={16} /> Back to routes
                </Link>
                <button
                    disabled={isSaving}
                    className="inline-flex items-center gap-2 rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-60"
                >
                    {isSaving ? (
                        <LoaderCircle size={16} className="animate-spin" />
                    ) : (
                        <Save size={16} />
                    )}{" "}
                    {isSaving ? "Saving..." : submitLabel}
                </button>
            </div>
            {error && (
                <div
                    role="alert"
                    className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
                >
                    {error}
                </div>
            )}
            <div className="rounded-xl border border-slate-200 bg-white p-5">
                <h2 className="text-sm font-semibold text-slate-900">Route information</h2>
                <p className="mt-1 text-xs text-slate-500">Set a clear name for this journey.</p>
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                    <label className="space-y-1.5">
                        <span className="text-xs font-medium text-slate-600">Route name *</span>
                        <input
                            required
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="e.g. Toronto to Ottawa"
                            className={inputClass}
                        />
                    </label>
                    <label className="space-y-1.5">
                        <span className="text-xs font-medium text-slate-600">Description</span>
                        <input
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Optional route description"
                            className={inputClass}
                        />
                    </label>
                </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
                <RouteStopsEditor stops={stops} onChange={setStops} />
            </div>
        </form>
    );
}
const inputClass =
    "w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100";
