
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, ChevronDown, ArrowUpRight } from "lucide-react";
import api from "@/lib/api";

type RouteOption = {
    id: string;
    name: string;
    stops: {
        name: string;
        stopIndex: number;
    }[];
};

function formatLocalDate(date: Date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

export function SearchPanel({
    compact = false,
}: {
    compact?: boolean;
}) {
    const router = useRouter();

    const [routes, setRoutes] = useState<RouteOption[]>([]);
    const [from, setFrom] = useState("");
    const [to, setTo] = useState("");
    const [date, setDate] = useState("");
    const [today, setToday] = useState("");
    const [passengers, setPassengers] = useState("1");

    useEffect(() => {
        const now = new Date();
        const tomorrow = new Date(now);

        tomorrow.setDate(tomorrow.getDate() + 1);

        setToday(formatLocalDate(now));
        setDate(formatLocalDate(tomorrow));

        api.get("/public/routes")
            .then((response) => {
                const data = response.data.data as RouteOption[];

                setRoutes(data);

                const stops = Array.from(
                    new Set(
                        data.flatMap((route) =>
                            route.stops.map((stop) => stop.name)
                        )
                    )
                );

                setFrom(stops[0] ?? "");
                setTo(stops[1] ?? "");
            })
            .catch(() => {});
    }, []);

    const stops = Array.from(
        new Set(
            routes.flatMap((route) =>
                route.stops.map((stop) => stop.name)
            )
        )
    );

    function submit(e: React.FormEvent) {
        e.preventDefault();

        if (!from || !to || from === to || !date) return;

        const params = new URLSearchParams({
            from,
            to,
            date,
            passengers,
        });

        router.push(`/trips?${params}`);
    }

    const labelClass =
        "mb-2 block px-1 text-[10px] font-bold uppercase tracking-[0.15em] text-[#94835b]";

    const fieldClass =
        "h-[42px] w-full min-w-0 appearance-none rounded-lg border border-transparent bg-transparent px-2.5 text-[14px] font-medium text-[#3d3217] outline-none transition-all duration-200 hover:bg-[#ffcd18]/[0.07] focus:border-[#eee4c5] focus:bg-white/80 focus:ring-2 focus:ring-[#ffcd18]/15";

    const selectClass = `${fieldClass} pr-8`;

    return (
        <form
            onSubmit={submit}
            className={`grid items-end ${
                compact
                    ? "grid-cols-1 gap-4"
                    : "grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[1.1fr_1.1fr_1fr_0.85fr_auto] lg:gap-0"
            }`}
        >
            {/* Departure */}
            <label className="block min-w-0 lg:pr-4">
                <span className={labelClass}>
                    Leaving from
                </span>

                <div className="relative">
                    <select
                        required
                        value={from}
                        onChange={(e) => setFrom(e.target.value)}
                        className={selectClass}
                    >
                        <option value="">Choose a city</option>

                        {stops.map((stop) => (
                            <option key={stop} value={stop}>
                                {stop}
                            </option>
                        ))}
                    </select>

                    <ChevronDown
                        size={15}
                        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#a89565]"
                    />
                </div>
            </label>

            {/* Destination */}
            <label className={`block min-w-0 lg:border-l lg:border-[#eee4c5] lg:px-4`}>
                <span className={labelClass}>
                    Going to
                </span>

                <div className="relative">
                    <select
                        required
                        value={to}
                        onChange={(e) => setTo(e.target.value)}
                        className={selectClass}
                    >
                        <option value="">Choose a city</option>

                        {stops
                            .filter((stop) => stop !== from)
                            .map((stop) => (
                                <option key={stop} value={stop}>
                                    {stop}
                                </option>
                            ))}
                    </select>

                    <ChevronDown
                        size={15}
                        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#a89565]"
                    />
                </div>
            </label>

            {/* Travel date */}
            <label className="block min-w-0 lg:border-l lg:border-[#eee4c5] lg:px-4">
                <span className={labelClass}>
                    Travel date
                </span>

                <input
                    required
                    min={today || undefined}
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className={fieldClass}
                />
            </label>

            {/* Passengers */}
            <label className="block min-w-0 lg:border-l lg:border-[#eee4c5] lg:px-4">
                <span className={labelClass}>
                    Passengers
                </span>

                <div className="relative">
                    <select
                        value={passengers}
                        onChange={(e) => setPassengers(e.target.value)}
                        className={selectClass}
                    >
                        {Array.from({ length: 8 }, (_, i) => (
                            <option key={i + 1} value={i + 1}>
                                {i + 1} {i === 0 ? "Traveller" : "Travellers"}
                            </option>
                        ))}
                    </select>

                    <ChevronDown
                        size={15}
                        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#a89565]"
                    />
                </div>
            </label>

            {/* Search button */}
            <div
                className={`lg:border-l lg:border-[#eee4c5] lg:pl-4 ${
                    compact ? "" : "sm:col-span-2 lg:col-span-1"
                }`}
            >
                <button
                    type="submit"
                    disabled={!date || !from || !to || from === to}
                    className="group flex h-[46px] w-full items-center justify-center gap-3 whitespace-nowrap rounded-xl bg-[#ffcd18] px-5 text-[13px] font-bold text-[#3d3217] shadow-sm transition-all duration-300 hover:bg-[#ffdf57] hover:shadow-[0_6px_20px_rgba(197,139,40,0.18)] disabled:cursor-not-allowed disabled:opacity-50 lg:min-w-[150px]"
                >
                    Search rides

                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#3d3217]/10 transition-all duration-300 group-hover:translate-x-0.5 group-hover:bg-[#3d3217]/15">
                        <ArrowUpRight size={16} />
                    </span>
                </button>
            </div>
        </form>
    );
}
