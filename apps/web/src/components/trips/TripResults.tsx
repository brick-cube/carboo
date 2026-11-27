"use client";

import { useEffect, useMemo, useState } from "react";
import api from "@/lib/api";

import type { Ride } from "./results/types";

import { TripPageHeader } from "./results/TripPageHeader";
import { TripSearchSection } from "./results/TripSearchSection";
import { TripResultsToolbar } from "./results/TripResultsToolbar";
import { RideCard } from "./results/RideCard";
import { TripResultsState } from "./results/TripResultsState";

export function TripResults({ initial }: { initial: Record<string, string> }) {
    const [rides, setRides] = useState<Ride[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [sort, setSort] = useState("departure");
    const [timeFilter, setTimeFilter] = useState("any");
    const [maxFare, setMaxFare] = useState("");

    const passengers = Number(initial.passengers || 1);
    const hasSearch = Boolean(initial.from?.trim() && initial.to?.trim() && initial.date?.trim());

    useEffect(() => {
        let cancelled = false;

        if (!hasSearch) {
            setRides([]);
            setError("");
            setLoading(false);
            return;
        }

        setLoading(true);
        setError("");
        setRides([]);

        api.get("/public/trips/search", {
            params: initial,
        })
            .then((response) => {
                if (!cancelled) {
                    setRides(response.data.data);
                }
            })
            .catch((e) => {
                if (!cancelled) {
                    setError(
                        e?.response?.data?.error?.message ??
                            "We couldn’t load departures right now.",
                    );
                }
            })
            .finally(() => {
                if (!cancelled) {
                    setLoading(false);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [hasSearch, initial.date, initial.from, initial.to, initial.passengers]);

    const sorted = useMemo(() => {
        return rides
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

                const fareMatches = !maxFare || ride.fare <= Number(maxFare);

                return timeMatches && fareMatches;
            })
            .sort((a, b) => {
                if (sort === "price") {
                    return a.fare - b.fare;
                }

                if (sort === "arrival") {
                    return new Date(a.endsAt).getTime() - new Date(b.endsAt).getTime();
                }

                return new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime();
            });
    }, [rides, sort, timeFilter, maxFare]);

    const stateType = !hasSearch
        ? "prompt"
        : loading
          ? "loading"
          : error
            ? "error"
            : !sorted.length
              ? "empty"
              : null;

    return (
        <main className="bg-background min-h-screen">
            <div className="container mx-auto max-w-7xl px-5 pt-6 pb-12 md:px-8 md:pt-9 lg:px-10">
                <TripPageHeader
                    from={initial.from || ""}
                    to={initial.to || ""}
                    date={initial.date || ""}
                    passengers={passengers}
                    resultCount={sorted.length}
                />

                <div className="mt-5 md:mt-6">
                    <TripSearchSection initial={initial} />
                </div>

                <section className="mt-10 md:mt-12">
                    {hasSearch && (
                        <TripResultsToolbar
                            sort={sort}
                            timeFilter={timeFilter}
                            maxFare={maxFare}
                            onSortChange={setSort}
                            onTimeFilterChange={setTimeFilter}
                            onMaxFareChange={setMaxFare}
                        />
                    )}

                    <div className="mt-5">
                        {stateType ? (
                            <TripResultsState type={stateType} error={error} />
                        ) : (
                            <div className="space-y-3">
                                {sorted.map((ride) => (
                                    <RideCard key={ride.id} ride={ride} passengers={passengers} />
                                ))}
                            </div>
                        )}
                    </div>
                </section>

                {!loading && !error && sorted.length > 0 && (
                    <div className="border-border mt-8 flex flex-col justify-between gap-3 border-t pt-5 sm:flex-row sm:items-center">
                        <p className="text-muted text-xs">
                            Showing {sorted.length}{" "}
                            {sorted.length === 1 ? "available ride" : "available rides"}.
                        </p>

                        <p className="text-muted text-xs font-medium">
                            Good journeys begin with Carboo.
                        </p>
                    </div>
                )}
            </div>
        </main>
    );
}
