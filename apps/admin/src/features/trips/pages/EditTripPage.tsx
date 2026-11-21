import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Plus, Save, Trash2 } from "lucide-react";
import { useTrip, useUpdateTripDetails } from "../hooks/useTrips";
import type { UpdateTripDetailsPayload } from "../types/trip.types";
import { formatDateTimeLocalInput, localDateTimeToUtc } from "../utils";

type StopDraft = UpdateTripDetailsPayload["stops"][number];
type FareDraft = UpdateTripDetailsPayload["fares"][number];

function errorMessage(error: any) {
    const body = error?.response?.data;
    const message = body?.error?.message ?? body?.message;
    const details = body?.error?.details;
    if (Array.isArray(details) && details.length)
        return `${message ?? "Validation failed."} ${details.map((item: any) => `${item.field ? `${item.field}: ` : ""}${item.message}`).join(" ")}`;
    return message ?? error?.message ?? "Could not save trip changes.";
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
            (query.data.stops ?? []).map((stop, index) => ({
                routeStopId: stop.routeStopId ?? null,
                name: stop.name,
                address: stop.address ?? null,
                latitude: stop.latitude ?? null,
                longitude: stop.longitude ?? null,
                arrivalOffsetMinutes:
                    stop.arrivalOffsetMinutes ??
                    (stop.scheduledArrivalAt
                        ? Math.round(
                              (new Date(stop.scheduledArrivalAt).getTime() -
                                  new Date(query.data.startsAt).getTime()) /
                                  60_000,
                          )
                        : index * 60),
                departureOffsetMinutes:
                    stop.departureOffsetMinutes ??
                    (stop.scheduledDepartureAt
                        ? Math.round(
                              (new Date(stop.scheduledDepartureAt).getTime() -
                                  new Date(query.data.startsAt).getTime()) /
                                  60_000,
                          )
                        : index * 60),
            })),
        );
        setFares(
            (query.data.fares ?? []).map((fare) => ({
                fromStopIndex: fare.fromStopIndex,
                toStopIndex: fare.toStopIndex,
                amount: Number(fare.amount),
                currency: fare.currency || "CAD",
                ...(fare.seatType ? { seatType: fare.seatType } : {}),
            })),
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
            setError(errorMessage(requestError));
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
                                className="grid items-center gap-3 rounded-xl bg-slate-50 p-3 md:grid-cols-[1fr_160px_160px]"
                            >
                                <div>
                                    <p className="text-xs text-slate-400">Stop {index + 1}</p>
                                    <p className="font-semibold text-slate-800">{stop.name}</p>
                                    <p className="text-xs text-slate-500">{stop.address}</p>
                                </div>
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
                        ))}
                    </div>
                </section>
                <section className="rounded-2xl border border-slate-200 bg-white p-5">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="font-bold text-slate-900">Fare rules</h2>
                            <p className="mt-1 text-xs text-slate-500">
                                Set a fare for each origin and destination pair.
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() =>
                                setFares((current) => [
                                    ...current,
                                    {
                                        fromStopIndex: 0,
                                        toStopIndex: Math.max(1, stops.length - 1),
                                        amount: 25,
                                        currency: "CAD",
                                    },
                                ])
                            }
                            className="inline-flex items-center gap-1 text-sm font-semibold text-orange-600"
                        >
                            <Plus size={15} /> Add fare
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
                                        onChange={(event) =>
                                            updateFare(index, {
                                                seatType: event.target.value || undefined,
                                            })
                                        }
                                        className={input}
                                    >
                                        <option value="">All seat types</option>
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
                                    disabled={fares.length <= 1}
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
