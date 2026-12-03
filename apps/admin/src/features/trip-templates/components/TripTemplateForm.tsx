import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, LoaderCircle, Save } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useTemplateRoutes, useTemplateVehicles } from "../hooks/useTripTemplates";
import { TemplateStopsEditor } from "./TemplateStopsEditor";
import { TemplateFaresEditor } from "./TemplateFaresEditor";
import { CANADA_TIMEZONES, WEEKDAYS } from "../utils/trip-template.utils";
import type {
    RecurrenceType,
    TemplateFareInput,
    TemplateStopInput,
    TripTemplatePayload,
    TripTemplateRecord,
    Weekday,
} from "../types/trip-template.types";

type Props = {
    initialTemplate?: TripTemplateRecord;
    onSubmit: (payload: TripTemplatePayload) => Promise<unknown>;
    isSaving: boolean;
    submitLabel: string;
};
export function TripTemplateForm({ initialTemplate, onSubmit, isSaving, submitLabel }: Props) {
    const navigate = useNavigate();
    const routesQuery = useTemplateRoutes();
    const vehiclesQuery = useTemplateVehicles();
    const routes = routesQuery.data ?? [];
    const vehicles = vehiclesQuery.data ?? [];
    const [name, setName] = useState(initialTemplate?.name ?? "");
    const [description, setDescription] = useState(initialTemplate?.description ?? "");
    const [routeId, setRouteId] = useState(initialTemplate?.routeId ?? "");
    const [vehicleId, setVehicleId] = useState(initialTemplate?.vehicleId ?? "");
    const [recurrenceType, setRecurrenceType] = useState<RecurrenceType>(
        initialTemplate?.recurrenceType ?? "WEEKLY",
    );
    const [weekdays, setWeekdays] = useState<Weekday[]>(
        (initialTemplate?.weekdays ?? [1, 2, 3, 4, 5]) as Weekday[],
    );
    const [startsOn, setStartsOn] = useState(
        initialTemplate?.startsOn?.slice(0, 10) ?? todayInCanada(),
    );
    const [endsOn, setEndsOn] = useState(initialTemplate?.endsOn?.slice(0, 10) ?? "");
    const [departureTime, setDepartureTime] = useState(initialTemplate?.departureTime ?? "08:00");
    const [arrivalTime, setArrivalTime] = useState(initialTemplate?.arrivalTime ?? "12:00");
    const [arrivalDayOffset, setArrivalDayOffset] = useState(
        initialTemplate?.arrivalDayOffset ?? 0,
    );
    const [timeZone, setTimeZone] = useState(initialTemplate?.timeZone ?? "America/Toronto");
    const [stops, setStops] = useState<TemplateStopInput[]>(
        initialTemplate?.stops?.map((s) => ({
            routeStopId: s.routeStopId,
            name: s.name,
            latitude: s.latitude,
            longitude: s.longitude,
            pickupLocations: s.pickupLocations ?? [],
            arrivalOffsetMinutes: s.arrivalOffsetMinutes,
            departureOffsetMinutes: s.departureOffsetMinutes,
        })) ?? [],
    );
    const [fares, setFares] = useState<TemplateFareInput[]>(
        initialTemplate?.fares?.map((f) => ({
            fromStopIndex: f.fromStopIndex,
            toStopIndex: f.toStopIndex,
            amount: Number(f.amount),
            currency: f.currency || "CAD",
            ...(f.seatType ? { seatType: f.seatType } : {}),
        })) ?? [],
    );
    const [error, setError] = useState("");
    const selectedRoute = useMemo(
        () => routes.find((route) => route.id === routeId),
        [routes, routeId],
    );

    useEffect(() => {
        if (!initialTemplate) return;
        setName(initialTemplate.name);
        setDescription(initialTemplate.description ?? "");
        setRouteId(initialTemplate.routeId);
        setVehicleId(initialTemplate.vehicleId);
        setRecurrenceType(initialTemplate.recurrenceType);
        setWeekdays((initialTemplate.weekdays ?? []) as Weekday[]);
        setStartsOn(initialTemplate.startsOn.slice(0, 10));
        setEndsOn(initialTemplate.endsOn?.slice(0, 10) ?? "");
        setDepartureTime(initialTemplate.departureTime);
        setArrivalTime(initialTemplate.arrivalTime);
        setArrivalDayOffset(initialTemplate.arrivalDayOffset);
        setTimeZone(initialTemplate.timeZone || "America/Toronto");
        setStops(
            initialTemplate.stops.map((s) => ({
                routeStopId: s.routeStopId,
                name: s.name,
                latitude: s.latitude,
                longitude: s.longitude,
                pickupLocations: s.pickupLocations ?? [],
                arrivalOffsetMinutes: s.arrivalOffsetMinutes,
                departureOffsetMinutes: s.departureOffsetMinutes,
            })),
        );
        setFares(
            initialTemplate.fares.map((f) => ({
                fromStopIndex: f.fromStopIndex,
                toStopIndex: f.toStopIndex,
                amount: Number(f.amount),
                currency: f.currency || "CAD",
                ...(f.seatType ? { seatType: f.seatType } : {}),
            })),
        );
    }, [initialTemplate]);

    useEffect(() => {
        if (!routeId || !selectedRoute) return;
        const routeStopIds = selectedRoute.stops.map((s) => s.id);
        if (stops.length && stops.every((s) => routeStopIds.includes(s.routeStopId))) return;
        setStops(
            selectedRoute.stops
                .slice()
                .sort((a, b) => a.stopIndex - b.stopIndex)
                .map((s, i) => ({
                    routeStopId: s.id,
                    pickupLocations: [],
                    arrivalOffsetMinutes: i === 0 ? 0 : i * 60,
                    departureOffsetMinutes: i === 0 ? 0 : i * 60,
                })),
        );
        setFares([]);
        // Route change should reset stop schedule and fares.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [routeId, selectedRoute]);

    function toggleWeekday(day: Weekday) {
        setWeekdays((current) =>
            current.includes(day)
                ? current.filter((d) => d !== day)
                : [...current, day].sort((a, b) => a - b),
        );
    }
    async function submit(event: React.FormEvent) {
        event.preventDefault();
        setError("");
        if (!name.trim()) return setError("Enter a template name.");
        if (!routeId) return setError("Select a route.");
        if (!vehicleId) return setError("Select a vehicle.");
        if (!startsOn) return setError("Choose a start date.");
        if (arrivalDayOffset * 1440 + minutesOfDay(arrivalTime) - minutesOfDay(departureTime) <= 0)
            return setError(
                "Arrival must be after departure. Choose a later arrival day if the trip is overnight.",
            );
        if (endsOn && endsOn < startsOn)
            return setError("End date must be on or after the start date.");
        if (recurrenceType !== "DAILY" && weekdays.length === 0)
            return setError("Choose at least one weekday for this recurrence.");
        if (!selectedRoute || selectedRoute.stops.length < 2)
            return setError("The selected route must have at least two stops.");
        if (stops.length !== selectedRoute.stops.length)
            return setError(
                "The stop schedule does not match the selected route. Re-select the route.",
            );
        if (
            stops.some(
                (s) =>
                    s.arrivalOffsetMinutes < 0 || s.departureOffsetMinutes < s.arrivalOffsetMinutes,
            )
        )
            return setError(
                "Stop offsets must be non-negative and departure must not be before arrival.",
            );
        if (
            fares.some(
                (f) =>
                    f.fromStopIndex >= f.toStopIndex ||
                    f.toStopIndex >= selectedRoute.stops.length ||
                    f.amount <= 0 ||
                    !Number.isFinite(f.amount),
            )
        )
            return setError(
                "Check each fare: destination must follow origin and amount must be greater than zero.",
            );
        if (!fares.length) return setError("Add at least one fare.");
        try {
            const payload: TripTemplatePayload = {
                name: name.trim(),
                description: description.trim(),
                routeId,
                vehicleId,
                recurrenceType,
                weekdays: recurrenceType === "DAILY" ? [] : weekdays,
                startsOn,
                ...(endsOn ? { endsOn } : {}),
                departureTime,
                arrivalTime,
                arrivalDayOffset,
                timeZone,
                durationMinutes:
                    arrivalDayOffset * 1440 +
                    minutesOfDay(arrivalTime) -
                    minutesOfDay(departureTime),
                stops: stops.map((stop) => {
                    const routeStop = selectedRoute.stops.find(
                        (item) => item.id === stop.routeStopId,
                    );
                    if (!routeStop)
                        throw new Error(
                            "A scheduled stop no longer belongs to the selected route. Re-select the route.",
                        );
                    return {
                        ...stop,
                        name: routeStop.name,
                        latitude: routeStop.latitude,
                        longitude: routeStop.longitude,
                        pickupLocations: routeStop.pickupLocations ?? [],
                    };
                }),
                fares,
            };
            await onSubmit(payload);
            navigate("/trip-templates");
        } catch (err: any) {
            setError(getTripTemplateErrorMessage(err));
        }
    }

    const loadingOptions = routesQuery.isLoading || vehiclesQuery.isLoading;
    return (
        <form onSubmit={submit} className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <Link
                    to="/trip-templates"
                    className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900"
                >
                    <ArrowLeft size={16} /> Back to templates
                </Link>
                <button
                    disabled={isSaving || loadingOptions}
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
            {(routesQuery.isError || vehiclesQuery.isError) && (
                <div
                    role="alert"
                    className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
                >
                    Could not load routes or vehicles. Check that the API is running and that active
                    routes and vehicles are available.
                </div>
            )}
            <section className="rounded-xl border border-slate-200 bg-white p-5">
                <h2 className="text-sm font-semibold text-slate-900">Template information</h2>
                <p className="mt-1 text-xs text-slate-500">
                    A template defines a reusable service schedule.
                </p>
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                    <Field label="Template name *">
                        <input
                            required
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="e.g. Toronto – Ottawa Express"
                            className={inputClass}
                        />
                    </Field>
                    <Field label="Description">
                        <input
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Weekday intercity coach service"
                            className={inputClass}
                        />
                    </Field>
                    <Field label="Route *">
                        <select
                            required
                            value={routeId}
                            onChange={(e) => setRouteId(e.target.value)}
                            className={inputClass}
                        >
                            <option value="">Select an active route</option>
                            {routes.map((route) => (
                                <option key={route.id} value={route.id}>
                                    {route.name}
                                </option>
                            ))}
                        </select>
                    </Field>
                    <Field label="Vehicle *">
                        <select
                            required
                            value={vehicleId}
                            onChange={(e) => setVehicleId(e.target.value)}
                            className={inputClass}
                        >
                            <option value="">Select an active vehicle</option>
                            {vehicles.map((vehicle) => (
                                <option key={vehicle.id} value={vehicle.id}>
                                    {vehicle.name} · {vehicle.registrationNumber} ·{" "}
                                    {vehicle.totalSeats} seats
                                </option>
                            ))}
                        </select>
                    </Field>
                </div>
                {loadingOptions && (
                    <p className="mt-3 text-xs text-slate-400">
                        Loading active routes and vehicles...
                    </p>
                )}
            </section>
            <section className="rounded-xl border border-slate-200 bg-white p-5">
                <h2 className="text-sm font-semibold text-slate-900">Recurrence schedule</h2>
                <p className="mt-1 text-xs text-slate-500">
                    Choose when this service should repeat.
                </p>
                <div className="mt-4 grid gap-4 md:grid-cols-3">
                    <Field label="Recurrence *">
                        <select
                            value={recurrenceType}
                            onChange={(e) => setRecurrenceType(e.target.value as RecurrenceType)}
                            className={inputClass}
                        >
                            <option value="DAILY">Daily</option>
                            <option value="WEEKLY">Weekly</option>
                            <option value="CUSTOM">Custom weekdays</option>
                        </select>
                    </Field>
                    <Field label="Starts on *">
                        <input
                            type="date"
                            value={startsOn}
                            onChange={(e) => setStartsOn(e.target.value)}
                            className={inputClass}
                        />
                    </Field>
                    <Field label="Ends on (optional)">
                        <input
                            type="date"
                            min={startsOn}
                            value={endsOn}
                            onChange={(e) => setEndsOn(e.target.value)}
                            className={inputClass}
                        />
                    </Field>
                </div>
                {recurrenceType !== "DAILY" && (
                    <div className="mt-4">
                        <p className="mb-2 text-xs font-medium text-slate-600">Operating days *</p>
                        <div className="flex flex-wrap gap-2">
                            {WEEKDAYS.map((day) => (
                                <button
                                    type="button"
                                    key={day.value}
                                    onClick={() => toggleWeekday(day.value)}
                                    className={`rounded-lg border px-3 py-2 text-xs font-semibold ${weekdays.includes(day.value) ? "border-orange-500 bg-orange-50 text-orange-700" : "border-slate-200 text-slate-500 hover:bg-slate-50"}`}
                                >
                                    {day.short}
                                </button>
                            ))}
                        </div>
                    </div>
                )}
                <div className="mt-4 grid gap-4 md:grid-cols-3">
                    <Field label="Departure time *">
                        <input
                            type="time"
                            value={departureTime}
                            onChange={(e) => setDepartureTime(e.target.value)}
                            className={inputClass}
                        />
                    </Field>
                    <Field label="Expected arrival time *">
                        <input
                            type="time"
                            value={arrivalTime}
                            onChange={(e) => setArrivalTime(e.target.value)}
                            className={inputClass}
                        />
                    </Field>
                    <Field label="Arrival day *">
                        <select
                            value={arrivalDayOffset}
                            onChange={(e) => setArrivalDayOffset(Number(e.target.value))}
                            className={inputClass}
                        >
                            {Array.from({ length: 8 }, (_, day) => (
                                <option key={day} value={day}>
                                    {day === 0
                                        ? "Same day"
                                        : day === 1
                                          ? "Next day"
                                          : `${day} days later`}
                                </option>
                            ))}
                        </select>
                    </Field>
                    <Field label="Time zone *">
                        <select
                            value={timeZone}
                            onChange={(e) => setTimeZone(e.target.value)}
                            className={inputClass}
                        >
                            {CANADA_TIMEZONES.map((zone) => (
                                <option key={zone.value} value={zone.value}>
                                    {zone.label}
                                </option>
                            ))}
                        </select>
                    </Field>
                    <Field label="Journey duration">
                        <input
                            readOnly
                            value={
                                arrivalDayOffset * 1440 +
                                minutesOfDay(arrivalTime) -
                                minutesOfDay(departureTime)
                            }
                            className={`${inputClass} bg-slate-50`}
                        />
                    </Field>
                </div>
                <p className="mt-3 text-xs text-slate-400">
                    Times are interpreted in the selected Canadian local timezone, including
                    daylight-saving changes.
                </p>
            </section>
            <section className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="mb-4">
                    <h2 className="text-sm font-semibold text-slate-900">Stop timings</h2>
                    <p className="mt-1 text-xs text-slate-500">
                        Stop order comes from the selected route. Set arrival and departure offsets
                        in minutes from the scheduled departure.
                    </p>
                </div>
                <TemplateStopsEditor route={selectedRoute} stops={stops} onChange={setStops} />
            </section>
            <section className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="mb-4">
                    <h2 className="text-sm font-semibold text-slate-900">Fares</h2>
                    <p className="mt-1 text-xs text-slate-500">
                        Configure passenger fares between stop pairs.
                    </p>
                </div>
                <TemplateFaresEditor route={selectedRoute} fares={fares} onChange={setFares} />
            </section>
        </form>
    );
}
function Field({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <label className="block min-w-0 space-y-1.5">
            <span className="text-xs font-medium text-slate-600">{label}</span>
            {children}
        </label>
    );
}
const inputClass =
    "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-100";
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
function minutesOfDay(value: string) {
    const [hours, minutes] = value.split(":").map(Number);
    return hours * 60 + minutes;
}
function getTripTemplateErrorMessage(error: any) {
    const responseData = error?.response?.data;
    const apiMessage = responseData?.error?.message ?? responseData?.message;
    const details = responseData?.error?.details;
    if (Array.isArray(details) && details.length) {
        return `${apiMessage ?? "Unable to save trip template."} ${details.map((item: any) => (item.field ? `${item.field}: ${item.message}` : item.message)).join(" ")}`;
    }
    return apiMessage ?? error?.message ?? "Unable to save trip template.";
}
