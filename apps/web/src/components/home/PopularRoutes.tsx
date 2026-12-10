"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, ArrowRight, Clock3, MapPin, MoveRight } from "lucide-react";
import api from "@/lib/api";
import { formatCad } from "@/lib/currency";

type Option = {
    id: string;
    name: string;
    _count: {
        trips: number;
        tripTemplates: number;
    };
    stops: {
        name: string;
        stopIndex: number;
    }[];
};

type Sample = {
    id: string;
    kind: string;
    startsAt: string;
    timeZone: string;
    fare: number;
    currency: string;
};

type Card = {
    routeName: string;
    from: string;
    to: string;
    via: string[];
    date: string;
    sample?: Sample;
};

export function PopularRoutes() {
    const [cards, setCards] = useState<Card[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let cancelled = false;

        const date = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

        async function loadRoutes() {
            try {
                const response = await api.get("/public/routes");

                const routes = (response.data.data as Option[])
                    .filter((route) =>
                        route.stops.length > 1 &&
                        route._count &&
                        route._count.trips + route._count.tripTemplates > 0,
                    )
                    .slice(0, 6);

                const options = await Promise.all(
                    routes.map(async (route) => {
                        const stops = [...route.stops].sort((a, b) => a.stopIndex - b.stopIndex);

                        const from = stops[0]!.name;
                        const to = stops.at(-1)!.name;
                        const via = stops.slice(1, -1).map((stop) => stop.name);

                        try {
                            const result = await api.get("/public/trips/search", {
                                params: {
                                    date,
                                    from,
                                    to,
                                    passengers: 1,
                                },
                            });

                            return {
                                routeName: route.name,
                                from,
                                to,
                                via,
                                date,
                                sample: (result.data.data as Sample[])[0],
                            };
                        } catch {
                            return { routeName: route.name, from, to, via, date };
                        }
                    }),
                );

                if (!cancelled) {
                    setCards(options.slice(0, 3));
                }
            } catch {
                if (!cancelled) {
                    setCards([]);
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        }

        loadRoutes();

        return () => {
            cancelled = true;
        };
    }, []);

    const formatTime = (sample: Sample) => {
        try {
            return new Intl.DateTimeFormat("en-US", {
                hour: "numeric",
                minute: "2-digit",
                hour12: true,
                timeZone: sample.timeZone,
            }).format(new Date(sample.startsAt));
        } catch {
            return "Departure available";
        }
    };

    const formatFare = (sample: Sample) => {
        try {
            return formatCad(sample.fare, 0);
        } catch {
            return `C$${sample.fare}`;
        }
    };

    if (loading) {
        return (
            <div className="grid gap-5 md:grid-cols-3">
                {[1, 2, 3].map((item) => (
                    <div
                        key={item}
                        className="border-border bg-surface h-[310px] animate-pulse rounded-xl border md:rounded-2xl"
                    />
                ))}
            </div>
        );
    }

    if (!cards.length) {
        return (
            <div className="border-border bg-surface rounded-xl border px-6 py-16 text-center md:rounded-2xl">
                <div className="bg-primary/15 mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-lg">
                    <MapPin size={20} className="text-primary" />
                </div>

                <h3 className="text-foreground text-lg font-semibold tracking-tight">
                    New routes are on their way
                </h3>

                <p className="text-muted mt-2 text-sm">
                    Popular routes will appear here as services are published.
                </p>

                <Link
                    href="/trips"
                    className="text-primary hover:text-primary-hover mt-6 inline-flex items-center gap-2 text-sm font-semibold transition-colors"
                >
                    Explore available rides
                    <ArrowRight size={15} />
                </Link>
            </div>
        );
    }

    return (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {cards.map((route, i) => (
                <Link
                    key={`${route.from}-${route.to}-${i}`}
                    href={`/trips?${new URLSearchParams({
                        from: route.from,
                        to: route.to,
                        date: route.date,
                        passengers: "1",
                    })}`}
                    className="group border-border bg-surface hover:border-primary/70 relative flex min-h-[310px] flex-col overflow-hidden rounded-xl border p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_45px_rgba(0,0,0,0.25)] md:rounded-2xl md:p-7"
                >
                    {/* Top row */}
                    <div className="flex items-center justify-between">
                        <span className="text-muted text-[10px] font-bold tracking-[0.18em] uppercase">
                            {route.routeName}
                        </span>

                        <span className="bg-primary/15 text-primary group-hover:bg-primary group-hover:text-background flex h-9 w-9 items-center justify-center rounded-lg transition-all duration-300 group-hover:rotate-45">
                            <ArrowUpRight size={17} />
                        </span>
                    </div>

                    {/* Destinations */}
                    <div className="mt-9">
                        <div className="flex items-start gap-4">
                            <div className="flex flex-col items-center pt-1">
                                <span className="border-primary bg-surface h-3 w-3 rounded-full border-[3px]" />

                                <span className="border-primary/50 my-1 h-9 w-px border-l border-dashed" />

                                <span className="bg-primary ring-primary/15 h-3 w-3 rounded-full ring-4" />
                            </div>

                            <div className="min-w-0 flex-1">
                                <div>
                                    <span className="text-muted mb-1 block text-[10px] font-semibold tracking-[0.12em] uppercase">
                                        DEPARTURE
                                    </span>

                                    <h3 className="text-foreground truncate text-[25px] leading-tight font-semibold tracking-[-0.045em] md:text-[28px]">
                                        {route.from}
                                    </h3>
                                </div>

                                {route.via.length > 0 && (
                                    <p className="text-muted mt-2 text-xs leading-5">
                                        Passing through <span className="text-foreground/75">{route.via.join(" · ")}</span>
                                    </p>
                                )}

                                <div className={route.via.length > 0 ? "mt-3" : "mt-5"}>
                                    <span className="text-muted mb-1 block text-[10px] font-semibold tracking-[0.12em] uppercase">
                                        ARRIVAL
                                    </span>

                                    <h3 className="text-foreground truncate text-[25px] leading-tight font-semibold tracking-[-0.045em] md:text-[28px]">
                                        {route.to}
                                    </h3>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Details */}
                    <div className="mt-auto">
                        <div className="border-border mt-7 flex items-center justify-between gap-3 border-t pt-5">
                            {route.sample ? (
                                <>
                                    <div>
                                        <span className="text-muted mb-2 flex items-center gap-1.5 text-[11px] font-medium">
                                            <Clock3 size={13} />
                                            {formatTime(route.sample)}
                                        </span>

                                        <span className="text-muted text-[10px] font-semibold tracking-[0.1em] uppercase">
                                            {route.sample.kind === "template"
                                                ? "Recurring service"
                                                : "Next available ride"}
                                        </span>
                                    </div>

                                    <div className="text-right">
                                        <span className="text-muted mb-1 block text-[10px] font-medium">
                                            Starting from
                                        </span>

                                        <span className="text-foreground text-lg font-bold tracking-tight">
                                            {formatFare(route.sample)}
                                        </span>
                                    </div>
                                </>
                            ) : (
                                <span className="text-muted text-xs font-medium">
                                    Check available service dates
                                </span>
                            )}
                        </div>

                        <div className="bg-surface-light group-hover:bg-primary mt-5 flex items-center justify-between rounded-lg px-4 py-3 transition-colors duration-300">
                            <span className="text-foreground group-hover:text-background text-xs font-bold transition-colors">
                                Explore this route
                            </span>

                            <MoveRight
                                size={16}
                                className="text-primary group-hover:text-background transition-all duration-300 group-hover:translate-x-1"
                            />
                        </div>
                    </div>
                </Link>
            ))}
        </div>
    );
}
