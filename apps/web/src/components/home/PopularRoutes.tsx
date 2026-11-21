
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
    ArrowUpRight,
    ArrowRight,
    Clock3,
    MapPin,
    MoveRight,
} from "lucide-react";
import api from "@/lib/api";

type Option = {
    id: string;
    name: string;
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
    from: string;
    to: string;
    date: string;
    sample?: Sample;
};

export function PopularRoutes() {
    const [cards, setCards] = useState<Card[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let cancelled = false;

        const date = new Date(Date.now() + 86400000)
            .toISOString()
            .slice(0, 10);

        async function loadRoutes() {
            try {
                const response = await api.get("/public/routes");

                const routes = (response.data.data as Option[])
                    .filter((route) => route.stops.length > 1)
                    .slice(0, 6);

                const options = await Promise.all(
                    routes.map(async (route) => {
                        const stops = [...route.stops].sort(
                            (a, b) => a.stopIndex - b.stopIndex
                        );

                        const from = stops[0]!.name;
                        const to = stops.at(-1)!.name;

                        try {
                            const result = await api.get(
                                "/public/trips/search",
                                {
                                    params: {
                                        date,
                                        from,
                                        to,
                                        passengers: 1,
                                    },
                                }
                            );

                            return {
                                from,
                                to,
                                date,
                                sample: (
                                    result.data.data as Sample[]
                                )[0],
                            };
                        } catch {
                            return { from, to, date };
                        }
                    })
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
            return new Intl.DateTimeFormat("en-IN", {
                hour: "numeric",
                minute: "2-digit",
                timeZone: sample.timeZone,
            }).format(new Date(sample.startsAt));
        } catch {
            return "Departure available";
        }
    };

    const formatFare = (sample: Sample) => {
        try {
            return new Intl.NumberFormat("en-IN", {
                style: "currency",
                currency: sample.currency,
                maximumFractionDigits: 0,
            }).format(sample.fare);
        } catch {
            return `${sample.fare} ${sample.currency}`;
        }
    };

    if (loading) {
        return (
            <div className="grid gap-5 md:grid-cols-3">
                {[1, 2, 3].map((item) => (
                    <div
                        key={item}
                        className="h-[290px] animate-pulse rounded-[24px] border border-[#eee4c5] bg-[#fffef5]"
                    />
                ))}
            </div>
        );
    }

    if (!cards.length) {
        return (
            <div className="rounded-[24px] border border-[#eee4c5] bg-[#fffef5] px-6 py-16 text-center">
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#ffdf57]/40">
                    <MapPin size={20} className="text-[#3d3217]" />
                </div>

                <h3 className="text-lg font-semibold tracking-tight text-[#3d3217]">
                    New routes are on their way
                </h3>

                <p className="mt-2 text-sm text-[#81734f]">
                    Popular routes will appear here as services are published.
                </p>

                <Link
                    href="/trips"
                    className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[#3d3217] hover:text-[#a27b00]"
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
                    className="group relative flex min-h-[310px] flex-col overflow-hidden rounded-[24px] border border-[#eee4c5] bg-[#fffef5] p-6 transition-all duration-300 hover:-translate-y-1 hover:border-[#ffcd18] hover:shadow-[0_18px_45px_rgba(61,50,23,0.08)] md:p-7"
                >
                    {/* Top row */}
                    <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#81734f]">
                            ROUTE 0{i + 1}
                        </span>

                        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#ffdf57]/45 text-[#3d3217] transition-all duration-300 group-hover:bg-[#ffcd18] group-hover:rotate-45">
                            <ArrowUpRight size={17} />
                        </span>
                    </div>

                    {/* Destination */}
                    <div className="mt-9">
                        <div className="flex items-start gap-4">
                            <div className="flex flex-col items-center pt-1">
                                <span className="h-3 w-3 rounded-full border-[3px] border-[#c58b28] bg-[#fffef5]" />

                                <span className="my-1 h-9 w-px border-l border-dashed border-[#c58b28]/50" />

                                <span className="h-3 w-3 rounded-full bg-[#ffcd18] ring-4 ring-[#ffdf57]/35" />
                            </div>

                            <div className="min-w-0 flex-1">
                                <div>
                                    <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.12em] text-[#a49a7c]">
                                        DEPARTURE
                                    </span>

                                    <h3 className="truncate text-[25px] font-semibold leading-tight tracking-[-0.045em] text-[#3d3217] md:text-[28px]">
                                        {route.from}
                                    </h3>
                                </div>

                                <div className="mt-5">
                                    <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.12em] text-[#a49a7c]">
                                        ARRIVAL
                                    </span>

                                    <h3 className="truncate text-[25px] font-semibold leading-tight tracking-[-0.045em] text-[#3d3217] md:text-[28px]">
                                        {route.to}
                                    </h3>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Details */}
                    <div className="mt-auto">
                        <div className="mt-7 flex items-center justify-between gap-3 border-t border-[#eee4c5] pt-5">
                            {route.sample ? (
                                <>
                                    <div>
                                        <span className="mb-2 flex items-center gap-1.5 text-[11px] font-medium text-[#81734f]">
                                            <Clock3 size={13} />
                                            {formatTime(route.sample)}
                                        </span>

                                        <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#a49a7c]">
                                            {route.sample.kind === "template"
                                                ? "Recurring service"
                                                : "Next available ride"}
                                        </span>
                                    </div>

                                    <div className="text-right">
                                        <span className="mb-1 block text-[10px] font-medium text-[#81734f]">
                                            Starting from
                                        </span>

                                        <span className="text-lg font-bold tracking-tight text-[#3d3217]">
                                            {formatFare(route.sample)}
                                        </span>
                                    </div>
                                </>
                            ) : (
                                <span className="text-xs font-medium text-[#81734f]">
                                    Check available service dates
                                </span>
                            )}
                        </div>

                        <div className="mt-5 flex items-center justify-between rounded-full bg-[#fffbea] px-4 py-3 transition-colors duration-300 group-hover:bg-[#ffcd18]">
                            <span className="text-xs font-bold text-[#3d3217]">
                                Explore this route
                            </span>

                            <MoveRight
                                size={16}
                                className="text-[#3d3217] transition-transform duration-300 group-hover:translate-x-1"
                            />
                        </div>
                    </div>
                </Link>
            ))}
        </div>
    );
}