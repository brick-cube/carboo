"use client";

import { useState } from "react";
import { ChevronDown, SlidersHorizontal } from "lucide-react";
import { CustomSelect } from "@/components/ui/CustomSelect";

type Props = {
    sort: string;
    timeFilter: string;
    maxFare: string;
    onSortChange: (value: string) => void;
    onTimeFilterChange: (value: string) => void;
    onMaxFareChange: (value: string) => void;
};

const labelClass = "mb-2 block text-[10px] font-bold uppercase tracking-[0.13em] text-muted";

const inputClass =
    "h-[46px] w-full rounded-lg border border-border bg-background px-3.5 text-sm font-semibold text-white outline-none transition-all placeholder:text-white/40 hover:border-primary/60";

export function TripResultsToolbar({
    sort,
    timeFilter,
    maxFare,
    onSortChange,
    onTimeFilterChange,
    onMaxFareChange,
}: Props) {
    const [filtersOpen, setFiltersOpen] = useState(false);
    const activeFilterCount =
        Number(timeFilter !== "any") + Number(Boolean(maxFare)) + Number(sort !== "departure");

    return (
        <div className="flex flex-col justify-between gap-5 xl:flex-row xl:items-end">
            <div className="flex items-end justify-between gap-3 xl:block">
                <div className="min-w-0">
                    <div className="mb-3 flex items-center gap-3">
                        <span className="bg-primary h-[2px] w-6" />
                        <span className="text-muted text-[10px] font-bold tracking-[0.2em] uppercase">
                            Your journey, your way
                        </span>
                    </div>

                    <h2 className="text-foreground text-3xl font-semibold tracking-[-0.055em] md:text-4xl">
                        Available <span className="text-primary">rides.</span>
                    </h2>

                    <p className="text-muted mt-3 text-xs leading-6">
                        Scheduled trips and recurring services that match your route.
                    </p>
                </div>
                <button
                    type="button"
                    aria-expanded={filtersOpen}
                    aria-controls="trip-search-filters"
                    onClick={() => setFiltersOpen((open) => !open)}
                    className="border-border bg-surface text-foreground hover:border-primary/50 mb-0.5 inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border px-3 text-xs font-semibold transition lg:hidden"
                >
                    <SlidersHorizontal size={15} className="text-primary" />
                    Filters
                    {activeFilterCount > 0 && (
                        <span className="bg-primary text-background flex size-5 items-center justify-center rounded-full text-[10px] font-bold">
                            {activeFilterCount}
                        </span>
                    )}
                    <ChevronDown
                        size={14}
                        className={`transition-transform ${filtersOpen ? "rotate-180" : ""}`}
                    />
                </button>
            </div>

            <div
                id="trip-search-filters"
                className={`${filtersOpen ? "grid" : "hidden"} grid-cols-1 gap-3 sm:grid-cols-3 lg:grid xl:min-w-[550px]`}
            >
                <div className="min-w-0">
                    <CustomSelect
                        label="Departure time"
                        value={
                            timeFilter === "any"
                                ? "Any time"
                                : timeFilter.charAt(0).toUpperCase() + timeFilter.slice(1)
                        }
                        onChange={(value) =>
                            onTimeFilterChange(
                                value.toLowerCase() === "any time" ? "any" : value.toLowerCase(),
                            )
                        }
                        options={["Any time", "Morning", "Afternoon", "Evening"]}
                        placeholder="Any time"
                        frontBgBlack={true}
                    />
                </div>

                <label className="min-w-0">
                    <span className={labelClass}>Maximum fare (C$)</span>

                    <input
                        aria-label="Maximum fare"
                        type="number"
                        min="0"
                        value={maxFare}
                        onChange={(e) => onMaxFareChange(e.target.value)}
                        placeholder="Any price"
                        className={inputClass}
                    />
                </label>

                <div className="min-w-0">
                    <CustomSelect
                        label="Sort by"
                        value={
                            sort === "price"
                                ? "Lowest fare"
                                : sort === "arrival"
                                  ? "Arrival time"
                                  : "Departure time"
                        }
                        onChange={(value) => {
                            const sortValues: Record<string, string> = {
                                "Departure time": "departure",
                                "Lowest fare": "price",
                                "Arrival time": "arrival",
                            };

                            onSortChange(sortValues[value] ?? "departure");
                        }}
                        options={["Departure time", "Lowest fare", "Arrival time"]}
                        placeholder="Departure time"
                        frontBgBlack={true}
                    />
                </div>
            </div>
        </div>
    );
}
