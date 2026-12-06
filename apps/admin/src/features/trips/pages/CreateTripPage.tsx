import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { getRoute, getRoutes, getVehicles } from "../services/trips.api";
import { useCreateTrip } from "../hooks/useTrips";
import type { CreateTripPayload } from "../types/trip.types";
import { getApiErrorMessage } from "../../../lib/error-message";

type StopInput = {
    routeStopId: string;
    arrivalOffsetMinutes: number;
    departureOffsetMinutes: number;
    pickupSchedules: NonNullable<CreateTripPayload["stops"][number]["pickupSchedules"]>;
};
type FareInput = {
    fromStopIndex: number;
    toStopIndex: number;
    amount: number;
    currency: string;
    seatType: string;
};

function defaultFarePairs(stopCount: number): FareInput[] {
    const fares: FareInput[] = [];
    for (let fromStopIndex = 0; fromStopIndex < stopCount - 1; fromStopIndex += 1) {
        for (let toStopIndex = fromStopIndex + 1; toStopIndex < stopCount; toStopIndex += 1) {
            fares.push({ fromStopIndex, toStopIndex, amount: 25, currency: "CAD", seatType: "" });
        }
    }
    return fares;
}

function localDateTimeToUtc(value: string, timeZone: string) {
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

export default function CreateTripPage() {
    const navigate = useNavigate();
    const routesQuery = useQuery({ queryKey: ["routes", "active"], queryFn: getRoutes });
    const vehiclesQuery = useQuery({ queryKey: ["vehicles", "active"], queryFn: getVehicles });
    const [routeId, setRouteId] = useState("");
    const [vehicleId, setVehicleId] = useState("");
    const [departureAt, setDepartureAt] = useState("");
    const [arrivalAt, setArrivalAt] = useState("");
    const [timeZone, setTimeZone] = useState("America/Toronto");
    const [stops, setStops] = useState<StopInput[]>([]);
    const [fares, setFares] = useState<FareInput[]>([
        { fromStopIndex: 0, toStopIndex: 1, amount: 25, currency: "CAD", seatType: "" },
    ]);
    const [error, setError] = useState("");
    const routes = routesQuery.data ?? [];
    const routeDetailQuery = useQuery({
        queryKey: ["routes", routeId],
        queryFn: () => getRoute(routeId),
        enabled: Boolean(routeId),
    });
    const selectedRoute = routeDetailQuery.data ?? routes.find((route) => route.id === routeId);
    const routeStops =
        selectedRoute?.stops?.slice().sort((a, b) => a.stopIndex - b.stopIndex) ?? [];

    useEffect(() => {
        if (!routeId || routeStops.length < 2) return;
        setStops(
            routeStops.map((stop, index) => {
                const pickupSchedules = (stop.pickupLocations ?? []).map((location, locationIndex) => ({
                    location,
                    arrivalOffsetMinutes: index * 60 + locationIndex * 10,
                    departureOffsetMinutes: index * 60 + locationIndex * 10 + 5,
                }));
                return {
                    routeStopId: stop.id,
                    pickupSchedules,
                    arrivalOffsetMinutes: pickupSchedules[0]?.arrivalOffsetMinutes ?? index * 60,
                    departureOffsetMinutes: pickupSchedules.at(-1)?.departureOffsetMinutes ?? index * 60,
                };
            }),
        );
        setFares(defaultFarePairs(routeStops.length));
        // The selected route determines the stop snapshot and default fare.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [routeId, routeDetailQuery.data]);

    const mutation = useCreateTrip();
    const canSubmit = Boolean(
        routeId && vehicleId && departureAt && arrivalAt && stops.length >= 2 && fares.length,
    );

    function updatePickupSchedule(
        stopIndex: number,
        pickupIndex: number,
        patch: Partial<StopInput["pickupSchedules"][number]>,
    ) {
        setStops((current) =>
            current.map((stop, index) => {
                if (index !== stopIndex) return stop;
                const pickupSchedules = stop.pickupSchedules.map((schedule, itemIndex) =>
                    itemIndex === pickupIndex ? { ...schedule, ...patch } : schedule,
                );
                return {
                    ...stop,
                    pickupSchedules,
                    arrivalOffsetMinutes: pickupSchedules[0]?.arrivalOffsetMinutes ?? stop.arrivalOffsetMinutes,
                    departureOffsetMinutes: pickupSchedules.at(-1)?.departureOffsetMinutes ?? stop.departureOffsetMinutes,
                };
            }),
        );
    }

    async function submit(event: React.FormEvent) {
        event.preventDefault();
        setError("");
        try {
            if (!selectedRoute || routeStops.length < 2)
                throw new Error("Select a route with at least two stops.");
            const startsAt = localDateTimeToUtc(departureAt, timeZone);
            const endsAt = localDateTimeToUtc(arrivalAt, timeZone);
            if (endsAt <= startsAt) throw new Error("Expected arrival must be after departure.");
            if (stops.length !== routeStops.length)
                throw new Error(
                    "The stop schedule does not match the selected route. Re-select the route.",
                );
            if (
                stops.some(
                    (stop, index) =>
                        stop.arrivalOffsetMinutes < 0 ||
                        stop.departureOffsetMinutes < stop.arrivalOffsetMinutes ||
                        (index === 0 && stop.arrivalOffsetMinutes !== 0),
                )
            ) {
                throw new Error(
                    "Check stop offsets: they must be non-negative, the first arrival must be 0, and departures cannot precede arrivals.",
                );
            }
            const durationMinutes = (endsAt.getTime() - startsAt.getTime()) / 60_000;
            if (stops.some((stop) => stop.departureOffsetMinutes > durationMinutes))
                throw new Error(
                    "A stop departure offset cannot be later than the expected arrival.",
                );
            if (stops.some((stop) => stop.pickupSchedules.some((schedule, index) =>
                schedule.departureOffsetMinutes < schedule.arrivalOffsetMinutes ||
                (index > 0 && schedule.arrivalOffsetMinutes < stop.pickupSchedules[index - 1]!.departureOffsetMinutes) ||
                schedule.departureOffsetMinutes > durationMinutes,
            ))) {
                throw new Error("Pickup location times must be in order and fall within the trip duration.");
            }
            for (let fromStopIndex = 0; fromStopIndex < stops.length - 1; fromStopIndex += 1) {
                for (let toStopIndex = fromStopIndex + 1; toStopIndex < stops.length; toStopIndex += 1) {
                    if (!fares.some((fare) => fare.fromStopIndex === fromStopIndex && fare.toStopIndex === toStopIndex && !fare.seatType)) {
                        throw new Error(`Add an all-seat default fare from ${routeStops[fromStopIndex]?.name} to ${routeStops[toStopIndex]?.name}.`);
                    }
                }
            }

            const payload: CreateTripPayload = {
                routeId,
                vehicleId,
                startsAt: startsAt.toISOString(),
                endsAt: endsAt.toISOString(),
                timeZone,
                status: "DRAFT",
                currency: "CAD",
                stops: stops.map((stop) => {
                    const snapshot = routeStops.find(
                        (routeStop) => routeStop.id === stop.routeStopId,
                    );
                    if (!snapshot)
                        throw new Error(
                            "A scheduled stop no longer belongs to the selected route.",
                        );
                    return {
                        routeStopId: snapshot.id,
                        name: snapshot.name,
                        latitude: snapshot.latitude,
                        longitude: snapshot.longitude,
                        pickupLocations: snapshot.pickupLocations ?? [],
                        pickupSchedules: stop.pickupSchedules,
                        arrivalOffsetMinutes: stop.arrivalOffsetMinutes,
                        departureOffsetMinutes: stop.departureOffsetMinutes,
                    };
                }),
                fares: fares.map((fare) => ({
                    fromStopIndex: fare.fromStopIndex,
                    toStopIndex: fare.toStopIndex,
                    amount: Number(fare.amount),
                    currency: fare.currency,
                    ...(fare.seatType ? { seatType: fare.seatType } : {}),
                })),
            };
            const result = await mutation.mutateAsync(payload);
            const tripId = (result as any)?.id ?? (result as any)?.trip?.id;
            navigate(tripId ? `/trips/${tripId}` : "/trips");
        } catch (requestError) {
            setError(getApiErrorMessage(requestError, "Trip creation failed. Please try again."));
        }
    }

    return (
        <div className="mx-auto max-w-5xl space-y-6">
            <Link
                to="/trips"
                className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500"
            >
                <ArrowLeft size={16} /> Back to trips
            </Link>
            <div>
                <p className="text-xs font-bold tracking-[.18em] text-orange-600 uppercase">
                    Operations
                </p>
                <h1 className="mt-1 text-2xl font-bold text-slate-900">Create one-off trip</h1>
                <p className="mt-1 text-sm text-slate-500">
                    Create a dated departure with its own stop, fare and seat-inventory snapshots.
                </p>
            </div>
            <form onSubmit={submit} className="space-y-5">
                <section className="rounded-2xl border border-slate-200 bg-white p-5">
                    <h2 className="font-bold">Trip assignment</h2>
                    <div className="mt-4 grid gap-4 md:grid-cols-2">
                        <Field label="Route">
                            <select
                                required
                                value={routeId}
                                onChange={(event) => setRouteId(event.target.value)}
                                className={input}
                            >
                                <option value="">Select route</option>
                                {routes.map((route) => (
                                    <option key={route.id} value={route.id}>
                                        {route.name}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <Field label="Vehicle">
                            <select
                                required
                                value={vehicleId}
                                onChange={(event) => setVehicleId(event.target.value)}
                                className={input}
                            >
                                <option value="">Select vehicle</option>
                                {(vehiclesQuery.data ?? []).map((vehicle) => (
                                    <option key={vehicle.id} value={vehicle.id}>
                                        {vehicle.name}{" "}
                                        {vehicle.registrationNumber
                                            ? `· ${vehicle.registrationNumber}`
                                            : ""}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <Field label="Departure date & time">
                            <input
                                required
                                type="datetime-local"
                                value={departureAt}
                                onChange={(event) => setDepartureAt(event.target.value)}
                                className={input}
                            />
                        </Field>
                        <Field label="Expected arrival date & time">
                            <input
                                required
                                type="datetime-local"
                                value={arrivalAt}
                                onChange={(event) => setArrivalAt(event.target.value)}
                                className={input}
                            />
                        </Field>
                        <Field label="Time zone">
                            <input
                                required
                                value={timeZone}
                                onChange={(event) => setTimeZone(event.target.value)}
                                className={input}
                                placeholder="America/Toronto"
                            />
                        </Field>
                    </div>
                    <p className="mt-3 text-xs text-slate-400">
                        Entered times are interpreted in this timezone.
                    </p>
                </section>
                <section className="rounded-2xl border border-slate-200 bg-white p-5">
                    <div>
                        <h2 className="font-bold">Trip stops</h2>
                        <p className="mt-1 text-xs text-slate-500">
                            Offsets are minutes from the scheduled departure.
                        </p>
                    </div>
                    {!routeId ? (
                        <p className="mt-4 text-sm text-slate-500">
                            Choose a route to load its stop sequence.
                        </p>
                    ) : routeDetailQuery.isLoading ? (
                        <p className="mt-4 text-sm text-slate-500">Loading route stops…</p>
                    ) : routeStops.length < 2 ? (
                        <p className="mt-4 text-sm text-rose-600">
                            This route must have at least two stops before a trip can be created.
                        </p>
                    ) : (
                        <div className="mt-4 space-y-3">
                            {routeStops.map((stop, index) => (
                                <div
                                    key={stop.id}
                                    className="grid items-center gap-3 rounded-xl bg-slate-50 p-3 md:grid-cols-[1fr_150px_150px]"
                                >
                                    <div>
                                        <p className="text-xs text-slate-400">Stop {index + 1}</p>
                                        <p className="font-semibold text-slate-800">{stop.name}</p>
                                        {stop.pickupLocations?.length ? (
                                            <p className="mt-1 text-[10px] text-orange-700">
                                                Timings are configured per pickup location.
                                            </p>
                                        ) : null}
                                    </div>
                                    {stop.pickupLocations?.length ? (
                                        <div className="space-y-2 md:col-span-3">
                                            {stop.pickupLocations.map((location, pickupIndex) => {
                                                const schedule = stops[index]?.pickupSchedules[pickupIndex];
                                                if (!schedule) return null;
                                                return (
                                                    <div key={`${stop.id}-${location}`} className="grid gap-3 rounded-lg bg-white p-2 sm:grid-cols-[minmax(0,1fr)_150px_150px] sm:items-end">
                                                        <p className="truncate text-xs font-medium text-slate-700">{location}</p>
                                                        <Field label="Arrival offset (min)">
                                                            <input type="number" min="0" value={schedule.arrivalOffsetMinutes} disabled={index === 0 && pickupIndex === 0} onChange={(event) => updatePickupSchedule(index, pickupIndex, { arrivalOffsetMinutes: Number(event.target.value) })} className={input} />
                                                        </Field>
                                                        <Field label="Departure offset (min)">
                                                            <input type="number" min="0" value={schedule.departureOffsetMinutes} onChange={(event) => updatePickupSchedule(index, pickupIndex, { departureOffsetMinutes: Number(event.target.value) })} className={input} />
                                                        </Field>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    ) : (
                                        <>
                                    <Field label="Arrival offset (min)">
                                        <input
                                            type="number"
                                            min="0"
                                            value={stops[index]?.arrivalOffsetMinutes ?? 0}
                                            onChange={(event) =>
                                                setStops((current) =>
                                                    current.map((item, itemIndex) =>
                                                        itemIndex === index
                                                            ? {
                                                                  ...item,
                                                                  arrivalOffsetMinutes: Number(
                                                                      event.target.value,
                                                                  ),
                                                              }
                                                            : item,
                                                    ),
                                                )
                                            }
                                            className={input}
                                        />
                                    </Field>
                                    <Field label="Departure offset (min)">
                                        <input
                                            type="number"
                                            min="0"
                                            value={stops[index]?.departureOffsetMinutes ?? 0}
                                            onChange={(event) =>
                                                setStops((current) =>
                                                    current.map((item, itemIndex) =>
                                                        itemIndex === index
                                                            ? {
                                                                  ...item,
                                                                  departureOffsetMinutes: Number(
                                                                      event.target.value,
                                                                  ),
                                                              }
                                                            : item,
                                                    ),
                                                )
                                            }
                                            className={input}
                                        />
                                    </Field>
                                        </>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </section>
                <section className="rounded-2xl border border-slate-200 bg-white p-5">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="font-bold">Fares</h2>
                            <p className="mt-1 text-xs text-slate-500">
                                Every forward stop pair has an all-seat default fare. Add category-specific overrides if needed.
                            </p>
                        </div>
                        <button
                            type="button"
                            disabled={routeStops.length < 2}
                            onClick={() =>
                                setFares((current) => [
                                    ...current,
                                    {
                                        fromStopIndex: 0,
                                        toStopIndex: Math.min(1, routeStops.length - 1),
                                        amount: 25,
                                        currency: "CAD",
                                        seatType: "REGULAR",
                                    },
                                ])
                            }
                            className="inline-flex items-center gap-1 text-sm font-semibold text-orange-600 disabled:opacity-40"
                        >
                            <Plus size={15} /> Add seat-specific rate
                        </button>
                    </div>
                    <div className="mt-4 space-y-3">
                        {fares.map((fare, index) => (
                            <div
                                key={index}
                                className="grid gap-3 rounded-xl bg-slate-50 p-3 md:grid-cols-[1fr_1fr_120px_100px_140px_36px]"
                            >
                                <Field label="From stop">
                                    <select
                                        className={input}
                                        value={fare.fromStopIndex}
                                        disabled={!fare.seatType}
                                        onChange={(event) =>
                                            setFares((current) =>
                                                current.map((item, itemIndex) =>
                                                    itemIndex === index
                                                        ? {
                                                              ...item,
                                                              fromStopIndex: Number(
                                                                  event.target.value,
                                                              ),
                                                          }
                                                        : item,
                                                ),
                                            )
                                        }
                                    >
                                        {routeStops.map((stop, stopIndex) => (
                                            <option key={stop.id} value={stopIndex}>
                                                {stop.name}
                                            </option>
                                        ))}
                                    </select>
                                </Field>
                                <Field label="To stop">
                                    <select
                                        className={input}
                                        value={fare.toStopIndex}
                                        disabled={!fare.seatType}
                                        onChange={(event) =>
                                            setFares((current) =>
                                                current.map((item, itemIndex) =>
                                                    itemIndex === index
                                                        ? {
                                                              ...item,
                                                              toStopIndex: Number(
                                                                  event.target.value,
                                                              ),
                                                          }
                                                        : item,
                                                ),
                                            )
                                        }
                                    >
                                        {routeStops.map((stop, stopIndex) => (
                                            <option
                                                key={stop.id}
                                                value={stopIndex}
                                                disabled={stopIndex <= fare.fromStopIndex}
                                            >
                                                {stop.name}
                                            </option>
                                        ))}
                                    </select>
                                </Field>
                                <Field label="Amount (CAD)">
                                    <input
                                        type="number"
                                        min="0.01"
                                        step="0.01"
                                        value={fare.amount}
                                        onChange={(event) =>
                                            setFares((current) =>
                                                current.map((item, itemIndex) =>
                                                    itemIndex === index
                                                        ? {
                                                              ...item,
                                                              amount: Number(event.target.value),
                                                          }
                                                        : item,
                                                ),
                                            )
                                        }
                                        className={input}
                                    />
                                </Field>
                                <Field label="Currency">
                                    <input
                                        maxLength={3}
                                        value={fare.currency}
                                        onChange={(event) =>
                                            setFares((current) =>
                                                current.map((item, itemIndex) =>
                                                    itemIndex === index
                                                        ? {
                                                              ...item,
                                                              currency:
                                                                  event.target.value.toUpperCase(),
                                                          }
                                                        : item,
                                                ),
                                            )
                                        }
                                        className={input}
                                    />
                                </Field>
                                <Field label="Seat type">
                                    <select
                                        value={fare.seatType}
                                        disabled={!fare.seatType}
                                        onChange={(event) =>
                                            setFares((current) =>
                                                current.map((item, itemIndex) =>
                                                    itemIndex === index
                                                        ? { ...item, seatType: event.target.value }
                                                        : item,
                                                ),
                                            )
                                        }
                                        className={input}
                                    >
                                        <option value="" disabled={Boolean(fare.seatType)}>All seat types</option>
                                        {["REGULAR", "PREMIUM", "SLEEPER", "RECLINER"].map(
                                            (type) => (
                                                <option key={type}>{type}</option>
                                            ),
                                        )}
                                    </select>
                                </Field>
                                <button
                                    type="button"
                                    title="Remove fare"
                                    disabled={!fare.seatType}
                                    onClick={() =>
                                        setFares((current) =>
                                            current.filter((_, itemIndex) => itemIndex !== index),
                                        )
                                    }
                                    className="self-end rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30"
                                >
                                    <Trash2 size={17} />
                                </button>
                            </div>
                        ))}
                    </div>
                </section>
                {error && (
                    <p
                        role="alert"
                        className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"
                    >
                        {error}
                    </p>
                )}
                <div className="flex justify-end gap-3">
                    <Link
                        to="/trips"
                        className="rounded-xl border px-4 py-2.5 text-sm font-semibold"
                    >
                        Cancel
                    </Link>
                    <button
                        disabled={!canSubmit || mutation.isPending}
                        className="rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-40"
                    >
                        {mutation.isPending ? "Creating…" : "Create trip"}
                    </button>
                </div>
            </form>
        </div>
    );
}

const input =
    "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-orange-400";
function Field({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-slate-500">{label}</span>
            {children}
        </label>
    );
}
