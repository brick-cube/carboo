import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Clock3, MapPin, BusFront, Pencil } from "lucide-react";
import { useTrip } from "../hooks/useTrips";
import TripStatusBadge from "../components/TripStatusBadge";
import TripStatusControl from "../components/TripStatusControl";
import { formatDateTime } from "../utils";
import { money } from "../../../lib/adminData";
export default function TripDetailsPage() {
    const { id = "" } = useParams();
    const query = useTrip(id);
    const trip = query.data;
    if (query.isLoading) return <p className="p-8 text-sm text-slate-500">Loading trip…</p>;
    if (query.isError || !trip)
        return (
            <div className="rounded-2xl border bg-white p-8 text-center text-sm text-rose-600">
                Trip could not be loaded.{" "}
                <Link to="/trips" className="underline">
                    Back to trips
                </Link>
            </div>
        );
    const stops = [...(trip.stops ?? [])].sort((a, b) => a.stopIndex - b.stopIndex);
    return (
        <div className="space-y-6">
            <Link
                to="/trips"
                className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-slate-900"
            >
                <ArrowLeft size={16} /> Back to trips
            </Link>
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div>
                    <p className="text-xs font-bold tracking-[.18em] text-orange-600 uppercase">
                        Trip details
                    </p>
                    <h1 className="mt-1 text-2xl font-bold text-slate-900">
                        {trip.code ?? trip.tripCode ?? `TR-${trip.id.slice(0, 8).toUpperCase()}`}
                    </h1>
                    <div className="mt-2">
                        <TripStatusBadge status={trip.status} />
                    </div>
                </div>
                {(trip.status === "DRAFT" || trip.status === "SCHEDULED") &&
                    !trip._count?.bookings && (
                        <Link
                            to={`/trips/${trip.id}/edit`}
                            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                        >
                            <Pencil size={15} /> Edit trip schedule
                        </Link>
                    )}
            </div>
            <div className="grid gap-4 lg:grid-cols-3">
                <section className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-2">
                    <h2 className="font-bold text-slate-900">Journey overview</h2>
                    <div className="mt-5 grid gap-5 sm:grid-cols-2">
                        <Info
                            icon={<MapPin size={17} />}
                            label="Route"
                            value={trip.route?.name ?? "—"}
                        />
                        <Info
                            icon={<BusFront size={17} />}
                            label="Vehicle"
                            value={`${trip.vehicle?.name ?? "—"}${trip.vehicle?.registrationNumber ? ` · ${trip.vehicle.registrationNumber}` : ""}`}
                        />
                        <Info
                            icon={<Clock3 size={17} />}
                            label="Departure"
                            value={formatDateTime(trip.startsAt, trip.timeZone)}
                        />
                        <Info
                            icon={<Clock3 size={17} />}
                            label="Arrival"
                            value={formatDateTime(trip.endsAt, trip.timeZone)}
                        />
                    </div>
                    <div className="mt-7 border-t border-slate-100 pt-5">
                        <h3 className="text-sm font-bold text-slate-800">Stops</h3>
                        {stops.length ? (
                            <ol className="mt-4 space-y-4">
                                {stops.map((stop, i) => (
                                    <li
                                        key={stop.id ?? `${stop.stopIndex}-${stop.name}`}
                                        className="flex gap-3"
                                    >
                                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-orange-50 text-xs font-bold text-orange-700">
                                            {i + 1}
                                        </span>
                                        <div>
                                            <p className="font-semibold text-slate-800">
                                                {stop.name}
                                            </p>
                                            {stop.pickupLocations?.length && stop.pickupSchedules?.length ? (
                                                <div className="mt-2 space-y-1.5">
                                                    {stop.pickupSchedules.map((schedule) => {
                                                        const arrival = new Date(
                                                            new Date(trip.startsAt).getTime() + schedule.arrivalOffsetMinutes * 60_000,
                                                        ).toISOString();
                                                        const departure = new Date(
                                                            new Date(trip.startsAt).getTime() + schedule.departureOffsetMinutes * 60_000,
                                                        ).toISOString();
                                                        return (
                                                            <p key={schedule.location} className="text-xs text-slate-600">
                                                                <span className="font-medium text-orange-700">{schedule.location}</span>
                                                                <span className="ml-2">Arrival {formatDateTime(arrival, trip.timeZone)} · Departure {formatDateTime(departure, trip.timeZone)}</span>
                                                            </p>
                                                        );
                                                    })}
                                                </div>
                                            ) : (
                                                <>
                                                    {stop.pickupLocations?.length ? (
                                                        <p className="mt-1 text-xs text-orange-700">
                                                            Pickup locations: {stop.pickupLocations.join(" · ")}
                                                        </p>
                                                    ) : null}
                                                    <p className="mt-1 text-xs text-slate-500">
                                                        Arrival: {formatDateTime(stop.scheduledArrivalAt, trip.timeZone)} · Departure: {formatDateTime(stop.scheduledDepartureAt, trip.timeZone)}
                                                    </p>
                                                </>
                                            )}
                                        </div>
                                    </li>
                                ))}
                            </ol>
                        ) : (
                            <p className="mt-3 text-sm text-slate-500">
                                Stop snapshot was not included in the API response.
                            </p>
                        )}
                    </div>
                </section>
                <div className="space-y-4">
                    <section className="rounded-2xl border border-slate-200 bg-white p-5">
                        <h2 className="font-bold">Trip status</h2>
                        <p className="mt-2 text-sm text-slate-500">
                            Advance the trip through its permitted lifecycle.
                        </p>
                        <div className="mt-4">
                            <TripStatusControl trip={trip} />
                        </div>
                    </section>
                    <section className="rounded-2xl border border-slate-200 bg-white p-5">
                        <h2 className="font-bold">Inventory summary</h2>
                        <div className="mt-4 flex justify-between text-sm">
                            <span className="text-slate-500">Bookings</span>
                            <b>{trip._count?.bookings ?? "—"}</b>
                        </div>
                        <div className="mt-3 flex justify-between text-sm">
                            <span className="text-slate-500">Seat segments</span>
                            <b>{trip._count?.seatSegments ?? "—"}</b>
                        </div>
                        <div className="mt-3 flex justify-between text-sm">
                            <span className="text-slate-500">Template</span>
                            <b className="max-w-[55%] truncate">
                                {trip.template?.name ?? "Manual"}
                            </b>
                        </div>
                    </section>
                </div>
            </div>
            <section className="rounded-2xl border border-slate-200 bg-white p-5">
                <h2 className="font-bold">Fare table</h2>
                {trip.fares?.length ? (
                    <div className="mt-3 overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="text-left text-xs text-slate-400 uppercase">
                                <tr>
                                    <th className="py-2">From stop</th>
                                    <th>To stop</th>
                                    <th>Seat type</th>
                                    <th>Fare</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {trip.fares.map((fare, i) => (
                                    <tr key={fare.id ?? i}>
                                        <td className="py-3">
                                            {stops.find((s) => s.stopIndex === fare.fromStopIndex)
                                                ?.name ?? `Stop ${fare.fromStopIndex + 1}`}
                                        </td>
                                        <td>
                                            {stops.find((s) => s.stopIndex === fare.toStopIndex)
                                                ?.name ?? `Stop ${fare.toStopIndex + 1}`}
                                        </td>
                                        <td>{fare.seatType ?? "All seats"}</td>
                                        <td className="font-semibold">
                                            {money(fare.amount, fare.currency || "CAD")}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <p className="mt-3 text-sm text-slate-500">No fare details returned.</p>
                )}
            </section>
        </div>
    );
}
function Info({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
    return (
        <div className="flex gap-3">
            <span className="text-orange-600">{icon}</span>
            <div>
                <p className="text-xs text-slate-400">{label}</p>
                <p className="mt-1 text-sm font-semibold text-slate-800">{value}</p>
            </div>
        </div>
    );
}
