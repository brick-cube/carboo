"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AlertCircle, ArrowRight, Clock3, SlidersHorizontal, Users } from "lucide-react";
import api from "@/lib/api";
import { SearchPanel } from "@/components/home/SearchPanel";

type Ride = {
    id: string;
    kind: "trip" | "template";
    routeId: string;
    routeName: string;
    vehicleName: string;
    vehicleType: string | null;
    startsAt: string;
    endsAt: string;
    timeZone: string;
    fromStop: string;
    toStop: string;
    fromStopIndex: number;
    toStopIndex: number;
    fare: number;
    currency: string;
    availableSeats: number;
};

export function TripResults({ initial }: { initial: Record<string, string> }) {
    const [rides, setRides] = useState<Ride[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [sort, setSort] = useState("departure");
    const [timeFilter, setTimeFilter] = useState("any");
    const [maxFare, setMaxFare] = useState("");
    const passengers = Number(initial.passengers || 1);

    useEffect(() => {
        setLoading(true);
        setError("");
        api.get("/public/trips/search", { params: initial })
            .then((r) => setRides(r.data.data))
            .catch((e) =>
                setError(
                    e?.response?.data?.error?.message ?? "We couldn’t load departures right now.",
                ),
            )
            .finally(() => setLoading(false));
    }, [initial.date, initial.from, initial.to, initial.passengers]);

    const sorted = useMemo(
        () =>
            rides
                .filter((ride) => {
                    const hour = Number(
                        new Intl.DateTimeFormat("en-CA", {
                            hour: "2-digit",
                            hourCycle: "h23",
                            timeZone: ride.timeZone,
                        }).format(new Date(ride.startsAt)),
                    );
                    const timeMatches =
                        timeFilter === "any" ||
                        (timeFilter === "morning" && hour < 12) ||
                        (timeFilter === "afternoon" && hour >= 12 && hour < 17) ||
                        (timeFilter === "evening" && hour >= 17);
                    return timeMatches && (!maxFare || ride.fare <= Number(maxFare));
                })
                .sort((a, b) =>
                    sort === "price"
                        ? a.fare - b.fare
                        : sort === "arrival"
                          ? new Date(a.endsAt).getTime() - new Date(b.endsAt).getTime()
                          : new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime(),
                ),
        [rides, sort, timeFilter, maxFare],
    );

    const money = (n: number, c: string) =>
        new Intl.NumberFormat("en-CA", {
            style: "currency",
            currency: c || "CAD",
        }).format(n);

    return (
        <main className="trips-page">
            <div className="trips-container">
                <header className="trips-heading">
                    <div>
                        <Link href="/#search" className="trips-back-link">
                            ← Change your search
                        </Link>
                        <span className="trips-eyebrow">A better way to get there</span>
                        <h1>Find your kind of ride.</h1>
                        <p className="trips-summary">
                            {initial.from || "Any origin"} <span>→</span>{" "}
                            {initial.to || "Any destination"}
                            <i />{" "}
                            {initial.date
                                ? new Intl.DateTimeFormat("en-CA", {
                                      dateStyle: "full",
                                      timeZone: "UTC",
                                  }).format(new Date(`${initial.date}T12:00:00Z`))
                                : "Choose a date"}
                            <i /> {passengers} {passengers === 1 ? "traveller" : "travellers"}
                        </p>
                    </div>
                    <div className="trip-count-pill">
                        <span>{sorted.length.toString().padStart(2, "0")}</span>{" "}
                        {sorted.length === 1 ? "departure" : "departures"}
                    </div>
                </header>

                <section className="trip-search-shell" aria-label="Update your trip search">
                    <div className="trip-search-caption">
                        <span className="trip-search-mark">↗</span>
                        <div>
                            <b>Make it your trip</b>
                            <small>Choose a route and date to see what’s available.</small>
                        </div>
                    </div>
                    <SearchPanel compact />
                </section>

                <section className="trip-results-section">
                    <div className="trip-results-toolbar">
                        <div>
                            <span className="trips-eyebrow">Your journey, your way</span>
                            <h2>Available rides</h2>
                        </div>
                        <div className="trip-filters">
                            <label>
                                <span className="sr-only">Departure time</span>
                                <select
                                    aria-label="Filter departure time"
                                    value={timeFilter}
                                    onChange={(e) => setTimeFilter(e.target.value)}
                                    className="field"
                                >
                                    <option value="any">Any time</option>
                                    <option value="morning">Morning</option>
                                    <option value="afternoon">Afternoon</option>
                                    <option value="evening">Evening</option>
                                </select>
                            </label>
                            <label className="trip-max-fare">
                                Max fare{" "}
                                <input
                                    aria-label="Maximum fare"
                                    type="number"
                                    min="0"
                                    value={maxFare}
                                    onChange={(e) => setMaxFare(e.target.value)}
                                    placeholder="Any"
                                />
                            </label>
                            <label className="trip-sort-label">
                                <SlidersHorizontal size={15} />
                                <span className="sr-only">Sort departures</span>
                                <select
                                    aria-label="Sort departures"
                                    value={sort}
                                    onChange={(e) => setSort(e.target.value)}
                                    className="field"
                                >
                                    <option value="departure">Departure time</option>
                                    <option value="price">Lowest fare</option>
                                    <option value="arrival">Arrival time</option>
                                </select>
                            </label>
                        </div>
                    </div>
                    <p className="trip-match-note">
                        Scheduled trips and recurring services that match your route.
                    </p>

                    {loading ? (
                        <div className="trip-state-card">
                            <span className="trip-state-icon">✳</span>
                            <h2>Finding your next ride</h2>
                            <p>Checking trips and recurring schedules…</p>
                        </div>
                    ) : error ? (
                        <div className="trip-state-card trip-error">
                            <AlertCircle size={24} />
                            <h2>We hit a small bump</h2>
                            <p>{error}</p>
                        </div>
                    ) : !sorted.length ? (
                        <div className="trip-state-card">
                            <span className="trip-state-icon">⌕</span>
                            <h2>No rides found for this search</h2>
                            <p>
                                Try another date or adjust your filters. We check both scheduled
                                trips and recurring services.
                            </p>
                            <div className="trip-empty-search">
                                <SearchPanel compact />
                            </div>
                        </div>
                    ) : (
                        <div className="ride-list">
                            {sorted.map((ride) => {
                                const duration = Math.max(
                                    1,
                                    Math.round(
                                        (new Date(ride.endsAt).getTime() -
                                            new Date(ride.startsAt).getTime()) /
                                            3600000,
                                    ),
                                );
                                const time = (value: string) =>
                                    new Intl.DateTimeFormat("en-CA", {
                                        hour: "numeric",
                                        minute: "2-digit",
                                        timeZone: ride.timeZone,
                                    }).format(new Date(value));
                                return (
                                    <article key={ride.id} className="ride-card">
                                        <div className="ride-card-main">
                                            <div className="ride-card-topline">
                                                <span
                                                    className={`ride-kind ${ride.kind === "template" ? "ride-kind-recurring" : ""}`}
                                                >
                                                    <span />
                                                    {ride.kind === "template"
                                                        ? "RECURRING SERVICE"
                                                        : "SCHEDULED TRIP"}
                                                </span>
                                                <span className="ride-vehicle">
                                                    {ride.vehicleType ?? "Car or van"}
                                                </span>
                                            </div>
                                            <div className="ride-timeline">
                                                <div className="ride-time-stop">
                                                    <b>{time(ride.startsAt)}</b>
                                                    <span>{ride.fromStop}</span>
                                                </div>
                                                <div className="ride-time-track">
                                                    <span>{duration}h</span>
                                                    <div>
                                                        <i />
                                                        <i />
                                                    </div>
                                                </div>
                                                <div className="ride-time-stop">
                                                    <b>{time(ride.endsAt)}</b>
                                                    <span>{ride.toStop}</span>
                                                </div>
                                            </div>
                                            <div className="ride-meta">
                                                <span>
                                                    <Clock3 size={15} />
                                                    {duration} hour journey
                                                </span>
                                                <span>
                                                    <Users size={15} />
                                                    {ride.availableSeats} seats available
                                                </span>
                                                <span className="ride-route-name">
                                                    {ride.routeName}
                                                </span>
                                            </div>
                                        </div>
                                        <div className="ride-card-aside">
                                            <span className="ride-fare-caption">
                                                Fare per passenger
                                            </span>
                                            <strong>{money(ride.fare, ride.currency)}</strong>
                                            <Link
                                                href={`/trips/${encodeURIComponent(ride.id)}?from=${ride.fromStopIndex}&to=${ride.toStopIndex}&passengers=${passengers}`}
                                                className="ride-choose-button"
                                            >
                                                Choose ride <ArrowRight size={16} />
                                            </Link>
                                            <small>Secure checkout · 10-minute seat hold</small>
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    )}
                </section>
            </div>
        </main>
    );
}
