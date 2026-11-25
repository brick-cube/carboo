
"use client";

import { useEffect, useRef, useState } from "react";
import {
    CalendarDays,
    LockKeyhole,
    ShieldCheck,
    Timer,
    AlertCircle,
} from "lucide-react";

import type {
    BaggageOption,
    Hold,
    Seat,
    Trip,
} from "./trip-detail.types";

import { formatSeatType } from "./trip-detail.types";
import BookingConfirmation from "./BookingConfirmation";

type Props = {
    trip: Trip;
    fromIndex: number;
    toIndex: number;
    passengerCount: number;
    selectedSeats: Seat[];
    total: number;
    baggageOption: BaggageOption | null;
    baggageTotal: number;
    currency: string;
    hold: Hold | null;
    busy: boolean;
    error: string;
    onPay: () => void;
};

export default function BookingSummary({
    trip,
    fromIndex,
    toIndex,
    passengerCount,
    selectedSeats,
    total,
    baggageOption,
    baggageTotal,
    currency,
    hold,
    busy,
    error,
    onPay,
}: Props) {
    const [remainingSeconds, setRemainingSeconds] = useState(0);

    // Prevent automatic checkout from being triggered repeatedly.
    const autoCheckoutFor = useRef<string | null>(null);

    const money = (n: number) =>
        new Intl.NumberFormat("en-CA", {
            style: "currency",
            currency,
        }).format(n);

    const date = trip.startsAt
        ? new Intl.DateTimeFormat("en-CA", {
              dateStyle: "medium",
              timeZone: trip.timeZone,
          }).format(new Date(trip.startsAt))
        : (trip.date ?? "");

    const start = trip.startsAt
        ? new Intl.DateTimeFormat("en-CA", {
              hour: "numeric",
              minute: "2-digit",
              timeZone: trip.timeZone,
          }).format(new Date(trip.startsAt))
        : (trip.departureTime ?? "");

    const end = trip.endsAt
        ? new Intl.DateTimeFormat("en-CA", {
              hour: "numeric",
              minute: "2-digit",
              timeZone: trip.timeZone,
          }).format(new Date(trip.endsAt))
        : (trip.arrivalTime ?? "");

    /*
     * Countdown timer
     */
    useEffect(() => {
        if (!hold?.expiresAt) {
            setRemainingSeconds(0);
            return;
        }

        const expiry = new Date(hold.expiresAt).getTime();

        const updateTimer = () => {
            const remaining = Math.max(
                0,
                Math.ceil((expiry - Date.now()) / 1000),
            );

            setRemainingSeconds(remaining);
        };

        updateTimer();

        const interval = window.setInterval(updateTimer, 1000);

        return () => window.clearInterval(interval);
    }, [hold?.bookingId, hold?.expiresAt]);

    /*
     * Automatically initiate Stripe checkout once the hold exists.
     *
     * onPay uses the existing checkout endpoint and redirects
     * to the Stripe Checkout URL.
     */
    useEffect(() => {
        if (!hold || busy || remainingSeconds <= 0) return;

        if (autoCheckoutFor.current === hold.bookingId) return;

        autoCheckoutFor.current = hold.bookingId;

        onPay();
    }, [hold, busy, remainingSeconds, onPay]);

    const minutes = Math.floor(remainingSeconds / 60);
    const seconds = remainingSeconds % 60;

    const timerText = `${String(minutes).padStart(2, "0")}:${String(
        seconds,
    ).padStart(2, "0")}`;

    const isExpiringSoon = remainingSeconds > 0 && remainingSeconds <= 60;
    const isExpired = !!hold && remainingSeconds <= 0;

    return (
        <aside className="space-y-3 lg:sticky lg:top-20">
            <section className="surface overflow-hidden rounded-2xl">
                {/* Header */}
                <div className="border-border border-b px-4 py-3.5">
                    <h2 className="text-sm font-bold text-foreground">
                        Booking summary
                    </h2>

                    <p className="text-muted mt-1 text-[10px]">
                        {hold
                            ? "Your seats are held while you complete secure checkout."
                            : "Review your journey before continuing."}
                    </p>
                </div>

                <div className="space-y-3.5 p-4">
                    {/* Journey */}
                    <div>
                        <p className="text-muted text-[10px]">
                            Your journey
                        </p>

                        <p className="mt-1 truncate text-xs font-semibold text-foreground">
                            {trip.stops[fromIndex]?.name}
                        </p>

                        <div className="border-primary my-1.5 ml-1 h-4 border-l border-dashed" />

                        <p className="truncate text-xs font-semibold text-foreground">
                            {trip.stops[toIndex]?.name}
                        </p>
                    </div>

                    {/* Date and time */}
                    <div className="bg-muted/10 flex items-center gap-2.5 rounded-xl p-2.5">
                        <CalendarDays
                            size={15}
                            className="text-primary"
                        />

                        <div>
                            <p className="text-[11px] font-semibold text-foreground">
                                {date}
                            </p>

                            <p className="text-muted mt-0.5 text-[10px]">
                                {start} – {end}
                            </p>
                        </div>
                    </div>

                    {/* Passengers */}
                    <div className="flex justify-between text-xs">
                        <span className="text-muted">Passengers</span>
                        <b className="text-foreground">{passengerCount}</b>
                    </div>

                    {/* Selected seats */}
                    <div className="flex justify-between text-xs">
                        <span className="text-muted">Selected seats</span>
                        <b className="text-foreground">
                            {selectedSeats.length}/{passengerCount}
                        </b>
                    </div>

                    {/* Baggage */}
                    {baggageOption && (
                        <div className="flex items-start justify-between gap-3 text-xs">
                            <span className="text-muted">
                                Baggage · up to{" "}
                                {Number(baggageOption.weightKg)} kg ×{" "}
                                {passengerCount}
                            </span>

                            <b className="shrink-0 text-foreground">
                                {baggageTotal
                                    ? money(baggageTotal)
                                    : "Included"}
                            </b>
                        </div>
                    )}

                    {/* Individual seat fares */}
                    {selectedSeats.length > 0 && (
                        <div className="border-border space-y-1.5 border-t pt-3">
                            {selectedSeats.map((seat) => {
                                const fare = trip.fares.find(
                                    (item) =>
                                        item.fromStopIndex === fromIndex &&
                                        item.toStopIndex === toIndex &&
                                        (item.seatType === seat.seatType ||
                                            item.seatType === null),
                                );

                                return (
                                    <div
                                        key={seat.id}
                                        className="flex justify-between gap-3 text-xs"
                                    >
                                        <span className="text-muted">
                                            Seat {seat.seatNumber} ·{" "}
                                            {formatSeatType(seat.seatType)}
                                        </span>

                                        <b className="text-foreground">
                                            {money(
                                                Number(fare?.amount ?? 0) *
                                                    Number(
                                                        seat.priceMultiplier || 1,
                                                    ),
                                            )}
                                        </b>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {/* Total */}
                    <div className="border-border flex items-end justify-between border-t pt-3">
                        <div>
                            <p className="text-muted text-[10px]">
                                Total fare
                            </p>

                            <p className="mt-0.5 text-xl font-bold text-foreground">
                                {money(total + baggageTotal)}
                            </p>
                        </div>

                        <span className="text-muted pb-0.5 text-[10px]">
                            {selectedSeats.length} seats
                        </span>
                    </div>

                    {/* Errors */}
                    {!hold && error && (
                        <div
                            role="alert"
                            className="rounded-lg bg-red-500/10 p-3 text-xs text-red-400"
                        >
                            {error}
                        </div>
                    )}

                    {/* Reservation and checkout */}
                    {!hold ? (
                        <button
                            type="submit"
                            form="trip-booking-form"
                            disabled={
                                busy ||
                                selectedSeats.length !== passengerCount
                            }
                            className="btn-primary flex min-h-11 w-full items-center justify-center gap-2 rounded-xl text-xs font-bold disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            {busy
                                ? "Reserving your seats..."
                                : "Reserve seats & continue"}

                            <LockKeyhole size={16} />
                        </button>
                    ) : (
                        <div className="space-y-3">
                            {/* Hold countdown */}
                            <div
                                className={`rounded-xl border p-3 ${
                                    isExpired
                                        ? "border-red-500/30 bg-red-500/10"
                                        : isExpiringSoon
                                          ? "border-red-500/30 bg-red-500/10"
                                          : "border-primary/20 bg-primary/10"
                                }`}
                            >
                                <div className="flex items-center justify-between gap-3">
                                    <div className="flex items-center gap-2">
                                        <Timer
                                            size={17}
                                            className={
                                                isExpired || isExpiringSoon
                                                    ? "text-red-400"
                                                    : "text-primary"
                                            }
                                        />

                                        <div>
                                            <p className="text-[10px] font-bold text-foreground">
                                                {isExpired
                                                    ? "Seat hold expired"
                                                    : "Your seats are reserved"}
                                            </p>

                                            <p className="text-muted mt-0.5 text-[9px]">
                                                {isExpired
                                                    ? "Your reservation may need to be renewed."
                                                    : "Complete payment before the hold expires."}
                                            </p>
                                        </div>
                                    </div>

                                    <span
                                        className={`shrink-0 font-mono text-xl font-bold tabular-nums ${
                                            isExpired || isExpiringSoon
                                                ? "text-red-400"
                                                : "text-primary"
                                        }`}
                                    >
                                        {timerText}
                                    </span>
                                </div>

                                {!isExpired && (
                                    <div className="bg-background/60 mt-3 h-1.5 overflow-hidden rounded-full">
                                        <div
                                            className={`h-full rounded-full transition-all duration-1000 ${
                                                isExpiringSoon
                                                    ? "bg-red-400"
                                                    : "bg-primary"
                                            }`}
                                            style={{
                                                width: `${Math.min(
                                                    100,
                                                    (remainingSeconds / 300) *
                                                        100,
                                                )}%`,
                                            }}
                                        />
                                    </div>
                                )}
                            </div>

                            {/* Automatic checkout status */}
                            {busy && !isExpired && (
                                <div className="flex items-center justify-center gap-2 rounded-lg bg-surface-light px-3 py-3 text-[11px] font-medium text-muted">
                                    <span className="size-3 animate-spin rounded-full border-2 border-primary/30 border-t-primary" />
                                    Redirecting you to secure Stripe checkout...
                                </div>
                            )}

                            {isExpired && (
                                <div
                                    role="alert"
                                    className="flex items-start gap-2 rounded-lg bg-red-500/10 p-3 text-[11px] text-red-400"
                                >
                                    <AlertCircle
                                        size={15}
                                        className="mt-0.5 shrink-0"
                                    />
                                    Your seat reservation has expired. Please
                                    return to the booking flow to reserve again.
                                </div>
                            )}

                            {/* Existing confirmation and manual retry */}
                            {!isExpired && (
                                <BookingConfirmation
                                    hold={hold}
                                    timeZone={trip.timeZone}
                                    busy={busy}
                                    error={error}
                                    onPay={onPay}
                                />
                            )}
                        </div>
                    )}

                    {/* Keep the pre-reservation note out of the held checkout view. */}
                    {!hold && <div className="text-muted flex gap-2 text-[10px] leading-relaxed">
                        <ShieldCheck
                            size={14}
                            className="text-primary mt-0.5 shrink-0"
                        />

                        <span>
                            Secure checkout powered by Stripe. Seats are held
                            for 5 minutes after reservation.
                        </span>
                    </div>}
                </div>
            </section>
        </aside>
    );
}
