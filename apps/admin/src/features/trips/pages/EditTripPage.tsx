import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Plus, Save, Trash2 } from "lucide-react";
import { useTrip, useUpdateTripDetails } from "../hooks/useTrips";
import type { UpdateTripDetailsPayload } from "../types/trip.types";
import { formatDateTimeLocalInput, localDateTimeToUtc } from "../utils";
import { getApiErrorMessage } from "../../../lib/error-message";

type StopDraft = UpdateTripDetailsPayload["stops"][number];
type FareDraft = UpdateTripDetailsPayload["fares"][number];

function withDefaultFarePairs(fares: FareDraft[], stopCount: number): FareDraft[] {
    const complete = [...fares];
    for (let fromStopIndex = 0; fromStopIndex < stopCount - 1; fromStopIndex += 1) {
        for (let toStopIndex = fromStopIndex + 1; toStopIndex < stopCount; toStopIndex += 1) {
            if (!complete.some((fare) =>
                fare.fromStopIndex === fromStopIndex &&
                fare.toStopIndex === toStopIndex &&
                !fare.seatType,
            )) {
                complete.push({ fromStopIndex, toStopIndex, amount: 25, currency: "CAD" });
            }
        }
    }
    return complete;
}

export default function EditTripPage() {
    const { id = "" } = useParams();
    const navigate = useNavigate();
    const query = useTrip(id);
    const mutation = useUpdateTripDetails();
    const [stops, setStops] = useState<StopDraft[]>([]);
    const [fares, setFares] = useState<FareDraft[]>([]);
    const [departureAt, setDepartureAt] = useState("");
    const [arrivalAt, setArrivalAt] = useState("");
    const [error, setError] = useState("");

    useEffect(() => {
        if (!query.data) return;
        const timeZone = query.data.timeZone || "America/Toronto";
        setDepartureAt(formatDateTimeLocalInput(query.data.startsAt, timeZone));
        setArrivalAt(formatDateTimeLocalInput(query.data.endsAt, timeZone));
        setStops(
            (query.data.stops ?? []).map((stop, index) => {
                const arrivalOffsetMinutes = stop.arrivalOffsetMinutes ??
                    (stop.scheduledArrivalAt
                        ? Math.round(
                              (new Date(stop.scheduledArrivalAt).getTime() -
                                  new Date(query.data.startsAt).getTime()) /
                                  60_000,
                          )
                        : index * 60);
                const departureOffsetMinutes = stop.departureOffsetMinutes ??
                    (stop.scheduledDepartureAt
                        ? Math.round(
                              (new Date(stop.scheduledDepartureAt).getTime() -
                                  new Date(query.data.startsAt).getTime()) /
                                  60_000,
                          )
                        : index * 60);
                const pickupLocations = stop.pickupLocations ?? [];
                const savedSchedules = Array.isArray(stop.pickupSchedules) ? stop.pickupSchedules : [];
                const pickupSchedules = pickupLocations.map((location, pickupIndex) => {
                    const saved = savedSchedules.find((schedule) => schedule.location === location);
                    const arrival = saved?.arrivalOffsetMinutes ?? arrivalOffsetMinutes + pickupIndex * 10;
                    return {
                        location,
                        arrivalOffsetMinutes: arrival,
                        departureOffsetMinutes: saved?.departureOffsetMinutes ?? Math.max(arrival, departureOffsetMinutes + pickupIndex * 10),
                    };
                });
                return {
                    routeStopId: stop.routeStopId ?? null,
                    name: stop.name,
                    latitude: stop.latitude ?? null,
                    longitude: stop.longitude ?? null,
                    pickupLocations,
                    pickupSchedules,
                    arrivalOffsetMinutes: pickupSchedules[0]?.arrivalOffsetMinutes ?? arrivalOffsetMinutes,
                    departureOffsetMinutes: pickupSchedules.at(-1)?.departureOffsetMinutes ?? departureOffsetMinutes,
                };
            }),
        );
        setFares(
            withDefaultFarePairs((query.data.fares ?? []).map((fare) => ({
                fromStopIndex: fare.fromStopIndex,
                toStopIndex: fare.toStopIndex,
                amount: Number(fare.amount),
                currency: fare.currency || "CAD",
                ...(fare.seatType ? { seatType: fare.seatType } : {}),
            })), query.data.stops?.length ?? 0),
        );
    }, [query.data]);

    if (query.isLoading) return <p className="p-8 text-sm text-slate-500">Loading trip…</p>;
    if (query.isError || !query.data)
        return (
            <div className="rounded-xl bg-rose-50 p-6 text-sm text-rose-700">
                Could not load this trip.{" "}
                <Link to="/trips" className="underline">
                    Back to trips
                </Link>
            </div>
        );

    const trip = query.data;
    const canEdit =
        (trip.status === "DRAFT" || trip.status === "SCHEDULED") &&
        (trip._count?.bookings ?? 0) === 0;
    const updateStop = (index: number, patch: Partial<StopDraft>) =>
        setStops((current) =>
            current.map((stop, stopIndex) => (stopIndex === index ? { ...stop, ...patch } : stop)),
        );
    const updatePickupSchedule = (
        stopIndex: number,
        pickupIndex: number,
        patch: Partial<NonNullable<StopDraft["pickupSchedules"]>[number]>,
    ) =>
        setStops((current) => current.map((stop, index) => {
            if (index !== stopIndex) return stop;
            const pickupSchedules = (stop.pickupSchedules ?? []).map((schedule, itemIndex) =>
                itemIndex === pickupIndex ? { ...schedule, ...patch } : schedule,
            );
            return {
                ...stop,
                pickupSchedules,
                arrivalOffsetMinutes: pickupSchedules[0]?.arrivalOffsetMinutes ?? stop.arrivalOffsetMinutes,
                departureOffsetMinutes: pickupSchedules.at(-1)?.departureOffsetMinutes ?? stop.departureOffsetMinutes,
            };
        }));
    const updateFare = (index: number, patch: Partial<FareDraft>) =>
        setFares((current) =>
            current.map((fare, fareIndex) => (fareIndex === index ? { ...fare, ...patch } : fare)),
        );

    async function submit(event: React.FormEvent) {
        event.preventDefault();
        setError("");
        try {
            if (!stops.length || !fares.length)
                throw new Error("Keep at least one fare and all route stops.");
            const timeZone = trip.timeZone || "America/Toronto";
            const startsAt = localDateTimeToUtc(departureAt, timeZone);
            const endsAt = localDateTimeToUtc(arrivalAt, timeZone);
            if (endsAt <= startsAt) throw new Error("Arrival must be after departure.");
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
                throw new Error("A stop departure offset cannot be later than the trip arrival.");
            if (stops.some((stop) => (stop.pickupSchedules ?? []).some((schedule, index) =>
                schedule.departureOffsetMinutes < schedule.arrivalOffsetMinutes ||
                (index > 0 && schedule.arrivalOffsetMinutes < stop.pickupSchedules![index - 1]!.departureOffsetMinutes) ||
                schedule.departureOffsetMinutes > durationMinutes,
            ))) {
                throw new Error("Pickup location times must be in order and fall within the trip duration.");
            }
            for (let fromStopIndex = 0; fromStopIndex < stops.length - 1; fromStopIndex += 1) {
                for (let toStopIndex = fromStopIndex + 1; toStopIndex < stops.length; toStopIndex += 1) {
                    if (!fares.some((fare) => fare.fromStopIndex === fromStopIndex && fare.toStopIndex === toStopIndex && !fare.seatType)) {
                        throw new Error(`Add an all-seat default fare from ${stops[fromStopIndex]?.name} to ${stops[toStopIndex]?.name}.`);
                    }
                }
            }
            if (
                fares.some(
                    (fare) =>
                        fare.amount <= 0 ||
                        !Number.isFinite(fare.amount) ||
                        fare.fromStopIndex >= fare.toStopIndex ||
                        fare.toStopIndex >= stops.length,
                )
            ) {
                throw new Error("Check each fare amount and stop pair.");
            }
            await mutation.mutateAsync({
                id,
                payload: {
                    startsAt: startsAt.toISOString(),
                    endsAt: endsAt.toISOString(),
                    stops,
                    fares,
                },
            });
            navigate(`/trips/${id}`);
        } catch (requestError) {
            setError(getApiErrorMessage(requestError, "Could not save trip changes."));
        }
    }

    return (
        <div className="mx-auto max-w-5xl space-y-5">
            <Link
                to={`/trips/${id}`}
                className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500"
            >
                <ArrowLeft size={16} /> Back to trip
            </Link>
            <div>
                <p className="text-xs font-bold tracking-[.16em] text-orange-600 uppercase">
                    Operations / Trips
                </p>
                <h1 className="mt-1 text-2xl font-bold text-slate-900">Edit trip details</h1>
                <p className="mt-1 text-sm text-slate-500">
                    Adjust stop offsets and fare rules for this dated departure.
                </p>
            </div>
            {!canEdit && (
                <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                    This trip can’t be edited because it has bookings or has already started. Trips
                    with active seat locks are also protected by the API.
                </p>
            )}
            <form onSubmit={submit} className="space-y-5">
                <section className="rounded-2xl border border-slate-200 bg-white p-5">
                    <h2 className="font-bold text-slate-900">Departure and arrival</h2>
                    <p className="mt-1 text-xs text-slate-500">
                        Times use {trip.timeZone || "America/Toronto"}. Arrival can be extended to
                        account for a longer journey.
                    </p>
                    <div className="mt-4 grid gap-4 md:grid-cols-2">
                        <Field label="Departure date & time">
                            <input
                                required
                                type="datetime-local"
                                value={departureAt}
                                onChange={(event) => setDepartureAt(event.target.value)}
                                className={input}
                            />
                        </Field>
                        <Field label="Arrival date & time">
                            <input
                                required
                                type="datetime-local"
                                value={arrivalAt}
                                onChange={(event) => setArrivalAt(event.target.value)}
                                className={input}
                            />
                        </Field>
                    </div>
                </section>
                <section className="rounded-2xl border border-slate-200 bg-white p-5">
                    <h2 className="font-bold text-slate-900">Stop schedule</h2>
                    <p className="mt-1 text-xs text-slate-500">
                        Stop order and route snapshots stay fixed; edit the arrival and departure
                        offsets.
                    </p>
                    <div className="mt-4 space-y-3">
                        {stops.map((stop, index) => (
                            <div
                                key={`${stop.routeStopId}-${index}`}
                                className="grid gap-3 rounded-xl bg-slate-50 p-3"
                            >
                                <div>
                                    <p className="text-xs text-slate-400">Stop {index + 1}</p>
                                    <p className="font-semibold text-slate-800">{stop.name}</p>
                                </div>
                                {stop.pickupLocations?.length ? (
                                    <div className="space-y-2">
                                        <p className="text-[11px] font-semibold text-slate-600">
                                            Pickup location schedule · minutes from trip departure
                                        </p>
                                        {stop.pickupLocations.map((location, pickupIndex) => {
                                            const schedule = stop.pickupSchedules?.[pickupIndex];
                                            if (!schedule) return null;
                                            return (
                                                <div key={`${stop.routeStopId}-${location}`} className="grid gap-3 rounded-lg bg-white p-2.5 sm:grid-cols-[minmax(0,1fr)_150px_150px] sm:items-end">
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
                                    <div className="grid items-center gap-3 md:grid-cols-2">
                                <Field label="Arrival offset (min)">
                                    <input
                                        type="number"
                                        min="0"
                                        value={stop.arrivalOffsetMinutes}
                                        onChange={(event) =>
                                            updateStop(index, {
                                                arrivalOffsetMinutes: Number(event.target.value),
                                            })
                                        }
                                        className={input}
                                    />
                                </Field>
                                <Field label="Departure offset (min)">
                                    <input
                                        type="number"
                                        min="0"
                                        value={stop.departureOffsetMinutes}
                                        onChange={(event) =>
                                            updateStop(index, {
                                                departureOffsetMinutes: Number(event.target.value),
                                            })
                                        }
                                        className={input}
                                    />
                                </Field>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </section>
                <section className="rounded-2xl border border-slate-200 bg-white p-5">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="font-bold text-slate-900">Fare rules</h2>
                            <p className="mt-1 text-xs text-slate-500">
                                Every forward stop pair has an all-seat default fare. Add category-specific overrides if needed.
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() =>
                                setFares((current) => [
                                    ...current,
                                    {
                                        fromStopIndex: 0,
                                        toStopIndex: Math.min(1, stops.length - 1),
                                        amount: 25,
                                        currency: "CAD",
                                        seatType: "REGULAR",
                                    },
                                ])
                            }
                            className="inline-flex items-center gap-1 text-sm font-semibold text-orange-600"
                        >
                            <Plus size={15} /> Add seat-specific rate
                        </button>
                    </div>
                    <div className="mt-4 space-y-3">
                        {fares.map((fare, index) => (
                            <div
                                key={index}
                                className="grid gap-3 rounded-xl bg-slate-50 p-3 md:grid-cols-[1fr_1fr_130px_100px_140px_36px]"
                            >
                                <Field label="From stop">
                                    <select
                                        value={fare.fromStopIndex}
                                        disabled={!fare.seatType}
                                        onChange={(event) =>
                                            updateFare(index, {
                                                fromStopIndex: Number(event.target.value),
                                            })
                                        }
                                        className={input}
                                    >
                                        {stops.map((stop, stopIndex) => (
                                            <option key={stopIndex} value={stopIndex}>
                                                {stopIndex + 1}. {stop.name}
                                            </option>
                                        ))}
                                    </select>
                                </Field>
                                <Field label="To stop">
                                    <select
                                        value={fare.toStopIndex}
                                        disabled={!fare.seatType}
                                        onChange={(event) =>
                                            updateFare(index, {
                                                toStopIndex: Number(event.target.value),
                                            })
                                        }
                                        className={input}
                                    >
                                        {stops.map((stop, stopIndex) => (
                                            <option
                                                key={stopIndex}
                                                value={stopIndex}
                                                disabled={stopIndex <= fare.fromStopIndex}
                                            >
                                                {stopIndex + 1}. {stop.name}
                                            </option>
                                        ))}
                                    </select>
                                </Field>
                                <Field label="Amount">
                                    <input
                                        type="number"
                                        min="0.01"
                                        step="0.01"
                                        value={fare.amount}
                                        onChange={(event) =>
                                            updateFare(index, {
                                                amount: Number(event.target.value),
                                            })
                                        }
                                        className={input}
                                    />
                                </Field>
                                <Field label="Currency">
                                    <input
                                        maxLength={3}
                                        value={fare.currency}
                                        onChange={(event) =>
                                            updateFare(index, {
                                                currency: event.target.value.toUpperCase(),
                                            })
                                        }
                                        className={input}
                                    />
                                </Field>
                                <Field label="Seat type">
                                    <select
                                        value={fare.seatType ?? ""}
                                        disabled={!fare.seatType}
                                        onChange={(event) =>
                                            updateFare(index, {
                                                seatType: event.target.value || undefined,
                                            })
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
                                            current.filter((_, fareIndex) => fareIndex !== index),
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
                        to={`/trips/${id}`}
                        className="rounded-xl border px-4 py-2.5 text-sm font-semibold"
                    >
                        Cancel
                    </Link>
                    <button
                        disabled={!canEdit || mutation.isPending}
                        className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-40"
                    >
                        <Save size={16} />
                        {mutation.isPending ? "Saving…" : "Save changes"}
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
