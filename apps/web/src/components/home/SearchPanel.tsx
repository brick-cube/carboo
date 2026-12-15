"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, RotateCw } from "lucide-react";
import { CustomSelect } from "@/components/ui/CustomSelect";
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
    bgColorBlack = false,
    initialSearch,
}: {
    compact?: boolean;
    bgColorBlack?: boolean;
    initialSearch?: { from?: string; to?: string; date?: string; passengers?: string };
}) {
    const router = useRouter();

    const [routes, setRoutes] = useState<RouteOption[]>([]);
    const [routesLoaded, setRoutesLoaded] = useState(false);
    const [routesError, setRoutesError] = useState(false);
    const [routesAttempt, setRoutesAttempt] = useState(0);
    const [from, setFrom] = useState("");
    const [to, setTo] = useState("");
    const [date, setDate] = useState("");
    const [today, setToday] = useState("");
    const [passengers, setPassengers] = useState("1");

    // Read existing URL parameters and set today's minimum date.
    useEffect(() => {
        const now = new Date();
        const todayDate = formatLocalDate(now);

        setToday(todayDate);

        const params = initialSearch ? null : new URLSearchParams(window.location.search);
        const initialFrom = initialSearch?.from ?? params?.get("from") ?? "";
        const initialTo = initialSearch?.to ?? params?.get("to") ?? "";
        const initialDate = initialSearch?.date ?? params?.get("date") ?? "";
        const initialPassengers = initialSearch?.passengers ?? params?.get("passengers") ?? "1";

        setFrom(initialFrom);
        setTo(initialTo);

        // Only accept a date that is today or later.
        setDate(initialDate && initialDate >= todayDate ? initialDate : "");

        // Passenger count must be between 1 and 8.
        setPassengers(/^[1-8]$/.test(initialPassengers) ? initialPassengers : "1");
    }, [initialSearch?.from, initialSearch?.to, initialSearch?.date, initialSearch?.passengers]);

    // Fetch routes without automatically selecting any route.
    useEffect(() => {
        let active = true;
        setRoutesLoaded(false);
        setRoutesError(false);
        api.get("/public/routes")
            .then((response) => {
                if (!active) return;
                const data = response.data.data as RouteOption[];

                const orderedRoutes = data.map((route) => ({
                    ...route,
                    stops: [...route.stops].sort((a, b) => a.stopIndex - b.stopIndex),
                }));

                setRoutes(orderedRoutes);
                setRoutesLoaded(true);
            })
            .catch(() => {
                if (!active) return;
                setRoutes([]);
                setRoutesError(true);
                setRoutesLoaded(true);
            });
        return () => {
            active = false;
        };
    }, [routesAttempt]);

    // Every stop with a later stop on the same route can be a departure.
    const origins = Array.from(
        new Set(
            routes.flatMap((route) => route.stops.slice(0, -1).map((stop) => stop.name)),
        ),
    );

    // Available destinations based on selected origin.
    function destinationsFor(origin: string) {
        if (!origin) return [];

        return Array.from(
            new Set(
                routes
                    .flatMap((route) => {
                        const originIndexes = route.stops
                            .map((stop, index) => (stop.name === origin ? index : -1))
                            .filter((index) => index >= 0 && index < route.stops.length - 1);

                        return originIndexes.flatMap((index) =>
                            route.stops.slice(index + 1).map((stop) => stop.name),
                        );
                    }),
            ),
        );
    }

    const destinations = destinationsFor(from);

    // If a URL destination doesn't belong to the selected origin,
    // don't show it as a valid selection.
    useEffect(() => {
        if (!routesLoaded || !from || !to) return;

        if (!destinations.includes(to)) {
            setTo("");
        }
    }, [from, to, routes, routesLoaded]);

    function selectOrigin(origin: string) {
        setFrom(origin);
        setTo("");
    }

    const passengerOptions = Array.from(
        { length: 8 },
        (_, index) => `${index + 1} ${index === 0 ? "Traveller" : "Travellers"}`,
    );

    const selectedPassengerLabel = passengers ? passengerOptions[Number(passengers) - 1] : "";

    function submit(e: React.FormEvent) {
        e.preventDefault();

        if (
            !from ||
            !to ||
            from === to ||
            !date ||
            !passengers ||
            !origins.includes(from) ||
            !destinations.includes(to)
        ) {
            return;
        }

        const params = new URLSearchParams({
            from,
            to,
            date,
            passengers,
        });

        router.push(`/trips?${params.toString()}`);
    }

    const fieldClass = `h-[46px] w-full min-w-0 rounded-lg border ${
        bgColorBlack
            ? "bg-background border-border text-gray-300"
            : "bg-white border-gray-200 text-black"
    } px-3 text-[13px] font-medium outline-none transition-all duration-200 hover:border-primary/60 focus:border-primary focus:ring-2 focus:ring-primary/15`;

    const labelClass =
        "mb-2 block px-1 text-[10px] font-bold uppercase tracking-[0.15em] text-muted";

    const canSearch =
        Boolean(from) &&
        Boolean(to) &&
        from !== to &&
        Boolean(date) &&
        Boolean(passengers) &&
        origins.includes(from) &&
        destinations.includes(to);

    return (
        <form
            onSubmit={submit}
            className={`grid items-end ${
                compact
                    ? "grid-cols-1 min-[360px]:grid-cols-2 gap-3"
                    : "grid-cols-1 min-[360px]:grid-cols-2 gap-3 lg:grid-cols-[1.1fr_1.1fr_1fr_0.85fr_auto] lg:gap-0"
            }`}
        >
            {routesError && (
                <div className="col-span-full flex items-center justify-between gap-3 rounded-lg border border-border bg-surface px-3 py-2 text-xs text-muted" role="status">
                    <span>Couldn’t load route locations. Check your connection and try again.</span>
                    <button
                        type="button"
                        onClick={() => setRoutesAttempt((attempt) => attempt + 1)}
                        className="inline-flex shrink-0 items-center gap-1.5 font-semibold text-primary"
                    >
                        <RotateCw size={13} /> Retry
                    </button>
                </div>
            )}
            {/* Departure */}
            <div className="min-w-[145px] lg:pr-4">
                <CustomSelect
                    label="Leaving from"
                    value={from}
                    options={origins}
                    onChange={selectOrigin}
                    placeholder="Select departure city"
                    disabled={origins.length === 0}
                    frontBgBlack={bgColorBlack}
                    searchable
                    mobileDarkDropdown
                />
            </div>

            {/* Destination */}
            <div className="min-w-[145px] lg:border-l lg:border-gray-300 lg:px-4">
                <CustomSelect
                    label="Going to"
                    value={to}
                    options={destinations}
                    onChange={setTo}
                    placeholder={from ? "Select destination" : "Select departure first"}
                    disabled={!from || destinations.length === 0}
                    frontBgBlack={bgColorBlack}
                    searchable
                    mobileDarkDropdown
                />
            </div>

            {/* Travel date */}
            <label className="block min-w-[145px] lg:border-l lg:border-gray-300 lg:px-4">
                <span className={labelClass}>Travel date</span>

                <input
                    required
                    min={today || undefined}
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className={`${fieldClass} cursor-pointer ${bgColorBlack ? "dark-calendar" : "light-calendar"}`}
                />
            </label>

            {/* Passengers */}
            <div className="min-w-[145px] lg:border-l lg:border-gray-300 lg:px-4">
                <CustomSelect
                    label="Passengers"
                    value={selectedPassengerLabel}
                    options={passengerOptions}
                    onChange={(value) => {
                        const index = passengerOptions.indexOf(value);

                        setPassengers(index >= 0 ? String(index + 1) : "");
                    }}
                    placeholder="Select passengers"
                    frontBgBlack={bgColorBlack}
                />
            </div>

            {/* Search button */}
            <div
                className={`col-span-full lg:border-l lg:border-gray-300 lg:pl-4 ${
                    compact ? "" : "lg:col-span-1"
                }`}
            >
                <button
                    type="submit"
                    disabled={!canSearch}
                    className="group bg-primary text-background hover:bg-primary-hover flex h-[46px] w-full items-center justify-center gap-3 rounded-lg px-5 text-[13px] font-bold whitespace-nowrap shadow-sm transition-all duration-300 hover:shadow-[0_6px_20px_rgba(255,205,24,0.18)] disabled:cursor-not-allowed disabled:opacity-50 lg:min-w-[150px]"
                >
                    Search rides
                    <span className="bg-background/10 flex h-7 w-7 items-center justify-center rounded-md transition-all duration-300 group-hover:translate-x-0.5">
                        <ArrowUpRight size={16} />
                    </span>
                </button>
            </div>
        </form>
    );
}
