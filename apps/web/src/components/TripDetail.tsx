"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Clock3, MapPin, ShieldCheck } from "lucide-react";
import api from "@/lib/api";

type Seat = {
    id: string;
    seatNumber: string;
    label: string | null;
    seatType: string;
    x: number;
    y: number;
    width: number;
    height: number;
    priceMultiplier: number;
};
type Trip = {
    id: string;
    kind: "trip" | "template";
    date?: string;
    timeZone: string;
    startsAt?: string;
    endsAt?: string;
    departureTime?: string;
    arrivalTime?: string;
    route: { id: string; name: string };
    vehicle: { name: string; vehicleType: string | null; seats: Seat[] };
    stops: { stopIndex: number; name: string; address?: string | null }[];
    fares: {
        fromStopIndex: number;
        toStopIndex: number;
        amount: number | string;
        currency: string;
        seatType: string | null;
    }[];
    seatSegments?: {
        vehicleSeatId: string;
        segmentIndex: number;
        status: string;
        lock?: { expiresAt: string } | null;
    }[];
};

export function TripDetail({
    id,
    from,
    to,
    passengers,
}: {
    id: string;
    from: string;
    to: string;
    passengers: string;
}) {
    const [trip, setTrip] = useState<Trip | null>(null);
    const [selected, setSelected] = useState<string[]>([]);
    const [error, setError] = useState("");
    const count = Number(passengers),
        fromIndex = Number(from),
        toIndex = Number(to);
    useEffect(() => {
        api.get(`/public/trips/${encodeURIComponent(id)}`)
            .then((r) => setTrip(r.data.data))
            .catch(() => setError("This ride is no longer available."));
    }, [id]);
    const fareFor = (seat: Seat) => {
        const fare = trip?.fares.find(
            (f) =>
                f.fromStopIndex === fromIndex &&
                f.toStopIndex === toIndex &&
                (f.seatType === seat.seatType || f.seatType === null),
        );
        return fare ? Number(fare.amount) * Number(seat.priceMultiplier || 1) : 0;
    };
    const isAvailable = (seat: Seat) => {
        if (!trip?.seatSegments) return true;
        const segments = trip.seatSegments.filter(
            (s) =>
                s.vehicleSeatId === seat.id &&
                s.segmentIndex >= fromIndex &&
                s.segmentIndex < toIndex,
        );
        return (
            segments.length === toIndex - fromIndex &&
            segments.every(
                (s) =>
                    s.status === "AVAILABLE" ||
                    (s.status === "LOCKED" &&
                        s.lock?.expiresAt &&
                        new Date(s.lock.expiresAt) < new Date()),
            )
        );
    };
    const total = useMemo(
        () =>
            trip
                ? trip.vehicle.seats
                      .filter((s) => selected.includes(s.id))
                      .reduce((n, s) => n + fareFor(s), 0)
                : 0,
        [trip, selected],
    );
    if (error)
        return (
            <div className="container" style={{ padding: 70, textAlign: "center" }}>
                <p>{error}</p>
                <Link href="/trips" className="btn-secondary">
                    Back to search
                </Link>
            </div>
        );
    if (!trip)
        return (
            <div className="container" style={{ padding: 70 }}>
                Loading vehicle and seats…
            </div>
        );
    const departure = trip.startsAt
        ? new Intl.DateTimeFormat("en-CA", {
              dateStyle: "full",
              timeStyle: "short",
              timeZone: trip.timeZone,
          }).format(new Date(trip.startsAt))
        : `${trip.date} · ${trip.departureTime}`;
    const maxX = Math.max(1, ...trip.vehicle.seats.map((s) => s.x + s.width)),
        maxY = Math.max(1, ...trip.vehicle.seats.map((s) => s.y + s.height));
    const query = new URLSearchParams({
        tripId: trip.kind === "trip" ? trip.id : "",
        templateId: trip.kind === "template" ? trip.id : "",
        date: trip.date ?? "",
        from,
        to,
        passengers,
        seats: selected.join(","),
    });
    return (
        <div className="container" style={{ paddingTop: 38, paddingBottom: 60 }}>
            <Link
                href="/trips"
                style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 7,
                    color: "#607673",
                    fontSize: 13,
                }}
            >
                <ArrowLeft size={15} /> Back to rides
            </Link>
            <div
                className="trip-detail-grid"
                style={{
                    display: "grid",
                    gridTemplateColumns: "minmax(0,1.3fr) minmax(280px,.7fr)",
                    gap: 20,
                    marginTop: 18,
                }}
            >
                <section className="surface" style={{ padding: 25 }}>
                    <div className="eyebrow">
                        {trip.kind === "template"
                            ? "Recurring service · generated for your date"
                            : "Trip details"}
                    </div>
                    <h1 style={{ fontSize: 30, letterSpacing: "-.05em", margin: "8px 0 4px" }}>
                        {trip.route.name}
                    </h1>
                    <div style={{ fontSize: 14, color: "#607673" }}>
                        {trip.vehicle.name} · {trip.vehicle.vehicleType ?? "Car or van"}
                    </div>
                    <div
                        style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 12,
                            margin: "26px 0",
                            padding: 18,
                            background: "#f3f7f1",
                            borderRadius: 15,
                        }}
                    >
                        <div>
                            <b style={{ fontSize: 21 }}>
                                {trip.kind === "template"
                                    ? trip.departureTime
                                    : new Intl.DateTimeFormat("en-CA", {
                                          hour: "numeric",
                                          minute: "2-digit",
                                          timeZone: trip.timeZone,
                                      }).format(new Date(trip.startsAt!))}
                            </b>
                            <div style={{ fontSize: 12, color: "#607673" }}>
                                {trip.stops[fromIndex]?.name}
                            </div>
                        </div>
                        <div className="route-line" />
                        <div>
                            <b style={{ fontSize: 21 }}>
                                {trip.kind === "template"
                                    ? trip.arrivalTime
                                    : new Intl.DateTimeFormat("en-CA", {
                                          hour: "numeric",
                                          minute: "2-digit",
                                          timeZone: trip.timeZone,
                                      }).format(new Date(trip.endsAt!))}
                            </b>
                            <div style={{ fontSize: 12, color: "#607673" }}>
                                {trip.stops[toIndex]?.name}
                            </div>
                        </div>
                    </div>
                    <div style={{ fontWeight: 800, fontSize: 16, marginBottom: 5 }}>
                        Choose {count === 1 ? "your seat" : `${count} seats`}
                    </div>
                    <p style={{ fontSize: 12, color: "#607673", marginTop: 0 }}>
                        Your selected seats are held for 10 minutes when you continue.
                    </p>
                    <div
                        aria-label="Vehicle seat layout"
                        style={{
                            position: "relative",
                            width: "100%",
                            maxWidth: 460,
                            height: 330,
                            margin: "0 auto",
                            border: "1px solid #dfe8e2",
                            borderRadius: 18,
                            background: "linear-gradient(90deg,#f8faf7,#fff 18%,#fff 82%,#f8faf7)",
                            overflow: "hidden",
                        }}
                    >
                        <div
                            style={{
                                position: "absolute",
                                top: 10,
                                right: 12,
                                fontSize: 9,
                                color: "#91a39b",
                                fontWeight: 800,
                                letterSpacing: ".1em",
                            }}
                        >
                            FRONT
                        </div>
                        {trip.vehicle.seats.map((seat) => {
                            const available = isAvailable(seat),
                                chosen = selected.includes(seat.id);
                            const width = Math.max(34, Math.min(52, (seat.width / maxX) * 420));
                            const height = Math.max(32, Math.min(46, (seat.height / maxY) * 300));
                            return (
                                <button
                                    key={seat.id}
                                    type="button"
                                    disabled={!available}
                                    aria-pressed={chosen}
                                    onClick={() =>
                                        setSelected((current) =>
                                            chosen
                                                ? current.filter((id) => id !== seat.id)
                                                : current.length < count
                                                  ? [...current, seat.id]
                                                  : current,
                                        )
                                    }
                                    className={`seat ${chosen ? "selected" : ""} ${!available ? "unavailable" : ""}`}
                                    title={`${seat.seatNumber} · ${seat.seatType}`}
                                    style={{
                                        position: "absolute",
                                        left: `${Math.min(94, (seat.x / maxX) * 88 + 6)}%`,
                                        top: `${Math.min(87, (seat.y / maxY) * 82 + 10)}%`,
                                        width,
                                        height,
                                        padding: 2,
                                    }}
                                >
                                    {seat.seatNumber}
                                </button>
                            );
                        })}
                    </div>
                    <div
                        style={{
                            display: "flex",
                            gap: 16,
                            justifyContent: "center",
                            marginTop: 15,
                            fontSize: 11,
                            color: "#607673",
                        }}
                    >
                        <span>Available</span>
                        <span style={{ color: "#126b58" }}>Selected</span>
                        <span style={{ color: "#a4afab" }}>Unavailable</span>
                    </div>
                </section>
                <aside className="surface" style={{ padding: 25, height: "fit-content" }}>
                    <div className="eyebrow">Your journey</div>
                    <h2 style={{ fontSize: 19, margin: "8px 0 16px" }}>
                        {trip.stops[fromIndex]?.name} to {trip.stops[toIndex]?.name}
                    </h2>
                    <p
                        style={{
                            fontSize: 13,
                            color: "#607673",
                            display: "flex",
                            gap: 7,
                            alignItems: "center",
                        }}
                    >
                        <Clock3 size={15} />
                        {departure}
                    </p>
                    <div
                        style={{
                            borderTop: "1px solid #e3e9e3",
                            paddingTop: 14,
                            marginTop: 18,
                            display: "flex",
                            justifyContent: "space-between",
                            fontSize: 14,
                        }}
                    >
                        <span>
                            {selected.length} {selected.length === 1 ? "seat" : "seats"} selected
                        </span>
                        <b>
                            {new Intl.NumberFormat("en-CA", {
                                style: "currency",
                                currency: trip.fares[0]?.currency ?? "CAD",
                            }).format(total)}
                        </b>
                    </div>
                    <Link
                        aria-disabled={selected.length !== count}
                        onClick={(e) => {
                            if (selected.length !== count) e.preventDefault();
                        }}
                        href={`/checkout?${query}`}
                        className="btn-primary"
                        style={{
                            width: "100%",
                            marginTop: 18,
                            opacity: selected.length === count ? 1 : 0.5,
                        }}
                    >
                        Continue to checkout <ArrowRight size={15} />
                    </Link>
                    <p
                        style={{
                            fontSize: 11,
                            color: "#607673",
                            lineHeight: 1.55,
                            display: "flex",
                            gap: 6,
                            marginTop: 14,
                        }}
                    >
                        <ShieldCheck size={15} style={{ flexShrink: 0, color: "#126b58" }} />
                        Your seats are reserved for 10 minutes once checkout begins.
                    </p>
                </aside>
            </div>
            <section style={{ marginTop: 22 }} className="surface">
                <div style={{ padding: 22 }}>
                    <div className="eyebrow">Route stops</div>
                    <div
                        style={{
                            display: "grid",
                            gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))",
                            gap: 14,
                            marginTop: 16,
                        }}
                    >
                        {trip.stops.map((stop, i) => (
                            <div key={i} style={{ display: "flex", gap: 10, alignItems: "start" }}>
                                <MapPin
                                    size={16}
                                    color={i >= fromIndex && i <= toIndex ? "#126b58" : "#a8b5af"}
                                />
                                <div>
                                    <b style={{ fontSize: 13 }}>{stop.name}</b>
                                    <div style={{ fontSize: 11, color: "#607673", marginTop: 4 }}>
                                        {i === fromIndex
                                            ? "Boarding"
                                            : i === toIndex
                                              ? "Destination"
                                              : `Stop ${i + 1}`}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>
        </div>
    );
}
