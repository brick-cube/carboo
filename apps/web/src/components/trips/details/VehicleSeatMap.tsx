"use client";

import {
    Armchair,
    Check,
    DoorOpen,
    Grid2X2,
    RectangleHorizontal,
    Table2,
    Waves,
} from "lucide-react";

import type { Seat } from "./trip-detail.types";
import { formatSeatType } from "./trip-detail.types";

export type VehicleLayoutElement = {
    id: string;
    type: "AISLE" | "DOOR" | "STAIRCASE" | "DRIVER_AREA" | "WHEEL" | "WINDOW" | "TABLE" | "OTHER";
    label: string | null;
    x: number;
    y: number;
    width: number;
    height: number;
    rotation: number;
    metadata?: unknown;
};

type Props = {
    seats: Seat[];
    elements: VehicleLayoutElement[];
    canvasWidth: number;
    canvasHeight: number;
    selected: string[];
    passengerCount: number;
    isAvailable: (seat: Seat) => boolean;
    fareFor: (seat: Seat) => number;
    money: (amount: number) => string;
    disabled?: boolean;
    onToggle: (seat: Seat) => void;
};

function WheelIcon() {
    return (
        <span className="flex size-4 items-center justify-center rounded-full border-2 border-current">
            <span className="size-1 rounded-full bg-current" />
        </span>
    );
}

function getElementAppearance(element: VehicleLayoutElement) {
    const base = "absolute flex items-center justify-center overflow-hidden";

    switch (element.type) {
        case "DRIVER_AREA":
            return {
                className: `${base} rounded-xl border border-primary/30 bg-surface-light text-foreground`,
                icon: null,
            };

        case "AISLE":
            return {
                className: `${base} border border-dashed border-border/70 bg-surface-light/30`,
                icon: null,
            };

        case "DOOR":
            return {
                className: `${base} rounded-md border border-dashed border-primary/50 bg-primary/5 text-primary`,
                icon: <DoorOpen size={14} />,
            };

        case "STAIRCASE":
            return {
                className: `${base} rounded-md border border-border bg-surface-light text-muted`,
                icon: <Waves size={14} />,
            };

        case "WHEEL":
            return {
                className: `${base} rounded-lg border border-border bg-muted/50 text-foreground`,
                icon: <WheelIcon />,
            };

        case "WINDOW":
            return {
                className: `${base} border border-primary/20 bg-primary/5 text-primary`,
                icon: <RectangleHorizontal size={14} />,
            };

        case "TABLE":
            return {
                className: `${base} rounded-lg border border-border bg-surface-light text-muted`,
                icon: <Table2 size={14} />,
            };

        default:
            return {
                className: `${base} rounded-lg border border-border bg-surface-light text-muted`,
                icon: <Grid2X2 size={14} />,
            };
    }
}

const seatAppearance: Record<string, string> = {
    REGULAR:
        "border-slate-300 bg-slate-100 text-slate-700 hover:border-slate-500 hover:bg-slate-200",
    PREMIUM:
        "border-amber-400 bg-amber-100 text-amber-800 hover:border-amber-500 hover:bg-amber-200",
    SLEEPER:
        "border-violet-400 bg-violet-100 text-violet-800 hover:border-violet-500 hover:bg-violet-200",
    RECLINER: "border-sky-400 bg-sky-100 text-sky-800 hover:border-sky-500 hover:bg-sky-200",
    DRIVER: "border-slate-500 bg-slate-300 text-slate-800 hover:border-slate-600 hover:bg-slate-400",
    STAFF: "border-rose-400 bg-rose-100 text-rose-800 hover:border-rose-500 hover:bg-rose-200",
};

const seatSwatch: Record<string, string> = {
    REGULAR: "bg-slate-300",
    PREMIUM: "bg-amber-400",
    SLEEPER: "bg-violet-400",
    RECLINER: "bg-sky-400",
    DRIVER: "bg-slate-500",
    STAFF: "bg-rose-400",
};

export default function VehicleSeatMap({
    seats,
    elements,
    canvasWidth,
    canvasHeight,
    selected,
    passengerCount,
    isAvailable,
    fareFor,
    money,
    disabled = false,
    onToggle,
}: Props) {
    const safeWidth = Math.max(1, canvasWidth);
    const safeHeight = Math.max(1, canvasHeight);
    // The admin builder stores a portrait canvas (360 × 760 by default). Fit
    // that exact canvas inside the van body so percentages and rotations map
    // to the same coordinates the admin configured, without stretching it.
    const canvasWidthPercent = Math.min(72, (76 * (safeWidth / safeHeight)) / (500 / 800));
    const canvasHeightPercent = canvasWidthPercent * (500 / 800) * (safeHeight / safeWidth);
    const layoutElements = Array.isArray(elements) ? elements : [];
    const vehicleSeats = Array.isArray(seats) ? seats : [];

    const selectedSeats = vehicleSeats.filter((seat) => selected.includes(seat.id));

    const seatTypes = [...new Set(vehicleSeats.map((seat) => seat.seatType))];

    function getPosition(item: {
        x: number;
        y: number;
        width: number;
        height: number;
        rotation?: number;
    }): React.CSSProperties {
        return {
            left: `${(item.x / safeWidth) * 100}%`,
            top: `${(item.y / safeHeight) * 100}%`,
            width: `${(item.width / safeWidth) * 100}%`,
            height: `${(item.height / safeHeight) * 100}%`,
            transform:
                item.rotation && item.rotation !== 0 ? `rotate(${item.rotation}deg)` : undefined,
        };
    }

    function getSeatPosition(seat: Seat): React.CSSProperties {
        return {
            left: `${(seat.x / safeWidth) * 100}%`,
            top: `${(seat.y / safeHeight) * 100}%`,
            width: `${(seat.width / safeWidth) * 100}%`,
            height: `${(seat.height / safeHeight) * 100}%`,
            transform: `rotate(${seat.rotation ?? 0}deg)`,
        };
    }

    return (
        <section className="surface overflow-hidden rounded-2xl">
            {/* Header */}
            <div className="border-border border-b px-4 py-4 sm:px-5">
                <div className="flex items-start justify-between gap-3">
                    <div>
                        <div className="mb-2 flex items-center gap-2">
                            <span className="bg-primary h-[2px] w-5" />
                            <span className="text-muted text-[9px] font-bold tracking-[0.18em] uppercase">
                                Your journey
                            </span>
                        </div>

                        <h2 className="text-foreground text-sm font-bold">Choose your seats</h2>

                        <p className="text-muted mt-1 text-[11px]">
                            Select your preferred seats from the vehicle layout.
                        </p>
                    </div>

                    <div className="border-primary/20 bg-primary/10 shrink-0 rounded-lg border px-3 py-2 text-center">
                        <p className="text-muted text-[9px] font-bold tracking-wider uppercase">
                            Selected
                        </p>
                        <p className="text-primary mt-0.5 text-sm font-bold">
                            {selected.length} / {passengerCount}
                        </p>
                    </div>
                </div>

                {seatTypes.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                        {seatTypes.map((type) => (
                            <span
                                key={type}
                                className="border-border bg-background text-muted flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[10px] font-medium"
                            >
                                <i
                                    className={`size-3 rounded border border-black/10 ${seatSwatch[type] ?? seatSwatch.REGULAR}`}
                                />
                                {formatSeatType(type)}
                            </span>
                        ))}
                    </div>
                )}
            </div>

            {/* Vehicle */}
            <div className="bg-background/40 px-3 py-6 sm:px-5 sm:py-7">
                <div className="mx-auto w-full max-w-[360px]">
                    <div className="mb-3 flex flex-col items-center gap-1">
                        <span className="text-muted text-[9px] font-bold tracking-[0.2em] uppercase">
                            Front of vehicle
                        </span>
                        <span className="text-primary text-sm">↑</span>
                    </div>

                    {/* Fixed portrait vehicle body */}
                    <div
                        className="relative mx-auto w-full overflow-visible"
                        style={{
                            aspectRatio: "500 / 800",
                        }}
                        aria-label="Top-down Sterling vehicle layout"
                    >
                        {/* Vehicle exterior */}
                        <svg
                            viewBox="0 0 500 800"
                            preserveAspectRatio="none"
                            className="pointer-events-none absolute inset-0 z-0 h-full w-full"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                            aria-hidden="true"
                        >
                            {/* Outer body */}
                            <path
                                d="
                                    M155 18
                                    Q250 -1 345 18
                                    Q420 30 438 105
                                    L461 180
                                    L461 630
                                    Q461 710 410 755
                                    Q365 790 250 790
                                    Q135 790 90 755
                                    Q39 710 39 630
                                    L39 180
                                    L62 105
                                    Q80 30 155 18Z
                                "
                                className="fill-surface-light"
                                stroke="currentColor"
                                strokeWidth="5"
                            />

                            {/* Inner body */}
                            <path
                                d="
                                    M155 38
                                    Q250 20 345 38
                                    Q405 50 420 115
                                    L440 185
                                    L440 625
                                    Q440 690 392 730
                                    Q350 762 250 762
                                    Q150 762 108 730
                                    Q60 690 60 625
                                    L60 185
                                    L80 115
                                    Q95 50 155 38Z
                                "
                                className="fill-background"
                                stroke="currentColor"
                                strokeWidth="3"
                            />

                            {/* Front windshield */}
                            <path
                                d="
                                    M155 43
                                    Q250 25 345 43
                                    Q390 55 404 105
                                    L423 170
                                    Q250 204 77 170
                                    L96 105
                                    Q110 55 155 43Z
                                "
                                className="fill-surface"
                                stroke="currentColor"
                                strokeWidth="3"
                            />

                            {/* Rear window */}
                            <path
                                d="
                                    M70 658
                                    Q250 697 430 658
                                    L418 704
                                    Q398 745 350 750
                                    L150 750
                                    Q102 745 82 704Z
                                "
                                className="fill-surface"
                                stroke="currentColor"
                                strokeWidth="3"
                            />

                            {/* Side windows */}
                            <path
                                d="M78 210 V625"
                                stroke="currentColor"
                                strokeWidth="7"
                                className="text-border"
                            />

                            <path
                                d="M422 210 V625"
                                stroke="currentColor"
                                strokeWidth="7"
                                className="text-border"
                            />

                            <path
                                d="M91 215 V615"
                                stroke="currentColor"
                                strokeWidth="2"
                                className="text-border"
                            />

                            <path
                                d="M409 215 V615"
                                stroke="currentColor"
                                strokeWidth="2"
                                className="text-border"
                            />

                            {/* Mirrors */}
                            <path
                                d="M85 115 L48 88 Q33 85 28 101 L55 160"
                                stroke="currentColor"
                                strokeWidth="5"
                                className="text-muted"
                                strokeLinecap="round"
                            />

                            <path
                                d="M415 115 L452 88 Q467 85 472 101 L445 160"
                                stroke="currentColor"
                                strokeWidth="5"
                                className="text-muted"
                                strokeLinecap="round"
                            />

                            {/* Front wheels */}
                            <rect
                                x="17"
                                y="175"
                                width="28"
                                height="105"
                                rx="12"
                                className="fill-muted"
                            />

                            <rect
                                x="455"
                                y="175"
                                width="28"
                                height="105"
                                rx="12"
                                className="fill-muted"
                            />

                            {/* Rear wheels */}
                            <rect
                                x="17"
                                y="535"
                                width="28"
                                height="105"
                                rx="12"
                                className="fill-muted"
                            />

                            <rect
                                x="455"
                                y="535"
                                width="28"
                                height="105"
                                rx="12"
                                className="fill-muted"
                            />

                            {/* Rear bumper */}
                            <path
                                d="M150 765 Q250 782 350 765"
                                stroke="currentColor"
                                strokeWidth="3"
                                className="text-border"
                            />
                        </svg>

                        {/* The admin canvas, fitted without changing its proportions. */}
                        <div
                            className="absolute z-[2] overflow-hidden rounded-[20px]"
                            style={{
                                left: `${(100 - canvasWidthPercent) / 2}%`,
                                top: `${(100 - canvasHeightPercent) / 2}%`,
                                width: `${canvasWidthPercent}%`,
                                height: `${canvasHeightPercent}%`,
                            }}
                        >
                            {/* Layout elements */}
                            {layoutElements.map((element) => {
                                const appearance = getElementAppearance(element);

                                return (
                                    <div
                                        key={element.id}
                                        className={appearance.className}
                                        style={getPosition(element)}
                                        aria-label={
                                            element.label || element.type.replaceAll("_", " ")
                                        }
                                    >
                                        {appearance.icon}

                                        {element.label && (
                                            <span className="max-w-full truncate px-1 text-center text-[8px] font-semibold tracking-wide uppercase">
                                                {element.label}
                                            </span>
                                        )}

                                        {!element.label &&
                                            !appearance.icon &&
                                            element.type === "DRIVER_AREA" && (
                                                <span className="px-1 text-center text-[8px] font-bold tracking-wide uppercase">
                                                    Driver
                                                </span>
                                            )}
                                    </div>
                                );
                            })}

                            {/* Seats */}
                            {vehicleSeats.map((seat) => {
                                const available = isAvailable(seat);
                                const chosen = selected.includes(seat.id);

                                return (
                                    <button
                                        key={seat.id}
                                        type="button"
                                        disabled={!available || disabled}
                                        onClick={() => onToggle(seat)}
                                        aria-pressed={chosen}
                                        aria-label={`${seat.seatNumber}, ${formatSeatType(seat.seatType)}, ${money(fareFor(seat))}`}
                                        title={`${seat.seatNumber} · ${formatSeatType(seat.seatType)} · ${money(fareFor(seat))}`}
                                        className={`absolute z-10 flex flex-col items-center justify-center gap-1 overflow-hidden rounded-xl border-2 shadow-sm transition-all duration-200 ${
                                            chosen
                                                ? "border-primary bg-primary text-background shadow-primary/20 shadow-lg"
                                                : !available
                                                  ? `${seatAppearance[seat.seatType] ?? seatAppearance.REGULAR} cursor-not-allowed opacity-40 grayscale-[35%]`
                                                  : (seatAppearance[seat.seatType] ??
                                                    seatAppearance.REGULAR)
                                        } ${disabled ? "cursor-not-allowed" : ""}`}
                                        style={getSeatPosition(seat)}
                                    >
                                        {chosen ? (
                                            <Check size={17} strokeWidth={2.5} />
                                        ) : (
                                            <Armchair size={18} strokeWidth={1.8} />
                                        )}

                                        <span className="max-w-full truncate px-1 text-[10px] font-bold">
                                            {seat.seatNumber}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <p className="text-muted mt-5 text-center text-[9px]">
                        Sterling-style vehicle · Front facing up
                    </p>
                </div>

                {/* Legend */}
                <div className="border-border mx-auto mt-5 flex max-w-[390px] flex-wrap justify-center gap-x-5 gap-y-3 border-t pt-4">
                    <span className="text-muted flex items-center gap-2 text-[10px]">
                        <i className="border-border bg-surface size-3 rounded border" />
                        Available
                    </span>

                    <span className="text-muted flex items-center gap-2 text-[10px]">
                        <i className="bg-primary size-3 rounded" />
                        Selected
                    </span>

                    <span className="text-muted flex items-center gap-2 text-[10px]">
                        <i className="bg-surface-light size-3 rounded opacity-50" />
                        Unavailable
                    </span>
                </div>

                {/* Selected seats */}
                {selectedSeats.length > 0 && (
                    <div className="border-border bg-background mx-auto mt-4 max-w-[390px] rounded-xl border p-3">
                        <div className="mb-2 flex items-center justify-between gap-2">
                            <span className="text-muted text-[10px] font-bold tracking-wider uppercase">
                                Your selected seats
                            </span>

                            <span className="text-primary text-[10px] font-semibold">
                                {selectedSeats.length} of {passengerCount}
                            </span>
                        </div>

                        <div className="flex flex-wrap gap-2">
                            {selectedSeats.map((seat) => (
                                <span
                                    key={seat.id}
                                    className="border-primary/20 bg-primary/10 text-primary flex items-center gap-2 rounded-lg border px-3 py-2 text-[11px] font-semibold"
                                >
                                    <Armchair size={13} />
                                    {seat.seatNumber}

                                    <span className="text-foreground/70">
                                        {money(fareFor(seat))}
                                    </span>
                                </span>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </section>
    );
}
