"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, CalendarDays, LockKeyhole, ShieldCheck, Timer, AlertCircle } from "lucide-react";

import type { BaggageOption, Hold, Seat, Trip } from "./trip-detail.types";

import { formatSeatType } from "./trip-detail.types";
import BookingConfirmation from "./BookingConfirmation";
import { formatCad } from "@/lib/currency";
import { getTripSegmentTimes } from "./trip-times";

type Props = {
    trip: Trip;
    fromIndex: number;
    toIndex: number;
    boardingLocation: string;
    droppingLocation: string;
    passengerCount: number;
    selectedSeats: Seat[];
    total: number;
    baggageItems: { option: BaggageOption; quantity: number }[];
    baggageTotal: number;
    hold: Hold | null;
    busy: boolean;
    error: string;
    onPay: () => void;
};

export default function BookingSummary({
    trip,
    fromIndex,
    toIndex,
    boardingLocation,
    droppingLocation,
    passengerCount,
    selectedSeats,
    total,
    baggageItems,
    baggageTotal,
    hold,
    busy,
    error,
    onPay,
}: Props) {
    const [remainingSeconds, setRemainingSeconds] = useState(0);

    // Prevent automatic checkout from being triggered repeatedly.
    const autoCheckoutFor = useRef<string | null>(null);

    const money = (n: number) => formatCad(n);

    const segmentTimes = getTripSegmentTimes(trip, fromIndex, toIndex);
    const segmentStartTimestamp = segmentTimes.startsAt?.toISOString();
    const segmentEndTimestamp = segmentTimes.endsAt?.toISOString();
    const date = segmentStartTimestamp
        ? new Intl.DateTimeFormat("en-CA", {
              dateStyle: "medium",
              timeZone: trip.timeZone,
          }).format(new Date(segmentStartTimestamp))
        : (trip.date ?? "");

    const formatTripTime = (timestamp?: string, clock?: string) => {
        const clockMatch = !timestamp && clock ? /^(\d{1,2}):(\d{2})$/.exec(clock) : null;
        const value = timestamp
            ? new Date(timestamp)
            : clockMatch
              ? new Date(Date.UTC(2000, 0, 1, Number(clockMatch[1]), Number(clockMatch[2])))
              : null;
        if (!value) return clock ?? "";
        return new Intl.DateTimeFormat("en-US", {
            hour: "numeric",
            minute: "2-digit",
            hour12: true,
            timeZone: timestamp ? trip.timeZone : "UTC",
        }).format(value);
    };
    const start = formatTripTime(segmentStartTimestamp, trip.departureTime);
    const end = formatTripTime(segmentEndTimestamp, trip.arrivalTime);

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
            const remaining = Math.max(0, Math.ceil((expiry - Date.now()) / 1000));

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

    const timerText = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

    const isExpiringSoon = remainingSeconds > 0 && remainingSeconds <= 60;
    const isExpired = !!hold && remainingSeconds <= 0;
    const seatsReady = passengerCount > 0 && selectedSeats.length === passengerCount;

    return (
        <aside className="space-y-3 lg:sticky lg:top-20">
            <section className="surface overflow-hidden rounded-2xl">
                {/* Header */}
                <div className="border-border border-b px-4 py-3.5">
                    <h2 className="text-foreground text-sm font-bold">Booking summary</h2>

                    <p className="text-muted mt-1 text-[12px]">
                        {hold
                            ? "Your seats are held while you complete secure checkout."
                            : "Review your journey before continuing."}
                    </p>
                </div>

                <div className="space-y-3.5 p-4">
                    {/* Journey */}
                    <div>
                        <p className="text-muted text-[12px]">Your journey</p>
                        <div className="mt-1 flex min-w-0 items-center gap-2">
                            <div className="min-w-0 flex-1">
                                <p className="text-foreground truncate text-sm font-semibold">
                                    {trip.stops[fromIndex]?.name}
                                </p>
                                {boardingLocation && <p className="text-muted truncate text-[10px]">{boardingLocation}</p>}
                            </div>
                            <ArrowRight size={15} className="text-primary shrink-0" aria-hidden="true" />
                            <div className="min-w-0 flex-1 text-right">
                                <p className="text-foreground truncate text-sm font-semibold">
                                    {trip.stops[toIndex]?.name}
                                </p>
                                {droppingLocation && <p className="text-muted truncate text-[10px]">{droppingLocation}</p>}
                            </div>
                        </div>
                    </div>

                    {/* Date and time */}
                    <div className="bg-muted/10 flex items-center gap-2.5 rounded-xl p-2.5">
                        <CalendarDays size={15} className="text-primary" />

                        <div>
                            <p className="text-foreground text-[12px] font-semibold">{date}</p>

                            <p className="text-muted mt-0.5 text-[11px]">
                                {start} – {end}
                            </p>
                        </div>
                    </div>

                    {/* Passengers */}
                    <div className="flex justify-between text-sm">
                        <span className="text-muted">Passengers</span>
                        <b className="text-foreground">{passengerCount}</b>
                    </div>

                    {/* Selected seats */}
                    <div className="flex justify-between text-sm">
                        <span className="text-muted">Selected seats</span>
                        <b className="text-foreground">
                            {selectedSeats.length}/{passengerCount}
                        </b>
                    </div>

                    {/* Baggage */}
                    <div className="flex items-start justify-between gap-3 text-sm">
                        <span className="text-muted">Included baggage · 10 kg × {passengerCount}</span>
                        <b className="text-foreground shrink-0">Included</b>
                    </div>
                    {baggageItems.map(({ option, quantity }) => (
                        <div key={option.id} className="flex items-start justify-between gap-3 text-sm">
                            <span className="text-muted">Additional {Number(option.weightKg)} kg × {quantity}</span>
                            <b className="text-foreground shrink-0">{money(Number(option.price) * quantity)}</b>
                        </div>
                    ))}

                    {/* Individual seat fares */}
                    {selectedSeats.length > 0 && (
                        <div className="border-border space-y-1.5 border-t pt-3">
                            {selectedSeats.map((seat) => {
                                const fare = trip.fares.find(
                                    (item) =>
                                        item.fromStopIndex === fromIndex &&
                                        item.toStopIndex === toIndex &&
                                        (item.seatType === seat.seatType || item.seatType === null),
                                );

                                return (
                                    <div
                                        key={seat.id}
                                        className="flex justify-between gap-3 text-sm"
                                    >
                                        <span className="text-muted">
                                            Seat {seat.seatNumber} · {formatSeatType(seat.seatType)}
                                        </span>

                                        <b className="text-foreground">
                                            {money(
                                                Number(fare?.amount ?? 0) *
                                                    Number(seat.priceMultiplier || 1),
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
                            <p className="text-muted text-[12px]">Total fare</p>

                            <p className="text-foreground mt-0.5 text-xl font-bold">
                                {money(total + baggageTotal)}
                            </p>
                        </div>

                        <span className="text-muted pb-0.5 text-[11px]">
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
                            disabled={busy || selectedSeats.length !== passengerCount}
                            className={`bg-primary text-background hover:bg-primary-hover min-h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${seatsReady ? "hidden md:flex" : "flex"}`}
                        >
                            {busy ? "Reserving your seats..." : "Reserve seats & continue"}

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
                                            <p className="text-foreground text-[12px] font-bold">
                                                {isExpired
                                                    ? "Seat hold expired"
                                                    : "Your seats are reserved"}
                                            </p>

                                            <p className="text-muted mt-0.5 text-[11px]">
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
                                                isExpiringSoon ? "bg-red-400" : "bg-primary"
                                            }`}
                                            style={{
                                                width: `${Math.min(
                                                    100,
                                                    (remainingSeconds / 300) * 100,
                                                )}%`,
                                            }}
                                        />
                                    </div>
                                )}
                            </div>

                            {/* Automatic checkout status */}
                            {busy && !isExpired && (
                                <div className="bg-surface-light text-muted flex items-center justify-center gap-2 rounded-lg px-3 py-3 text-[12px] font-medium">
                                    <span className="border-primary/30 border-t-primary size-3 animate-spin rounded-full border-2" />
                                    Redirecting you to secure Stripe checkout...
                                </div>
                            )}

                            {isExpired && (
                                <div
                                    role="alert"
                                    className="flex items-start gap-2 rounded-lg bg-red-500/10 p-3 text-[12px] text-red-400"
                                >
                                    <AlertCircle size={15} className="mt-0.5 shrink-0" />
                                    Your seat reservation has expired. Please return to the booking
                                    flow to reserve again.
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
                    {!hold && (
                        <div className="text-muted flex gap-2 text-[12px] leading-relaxed">
                            <ShieldCheck size={14} className="text-primary mt-0.5 shrink-0" />

                            <span>
                                Secure checkout powered by Stripe. Seats are held for 5 minutes
                                after reservation.
                            </span>
                        </div>
                    )}
                </div>
            </section>
            {!hold && seatsReady && (
                <div className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-background p-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] shadow-[0_-8px_24px_rgba(0,0,0,0.28)] md:hidden">
                    <div className="mx-auto max-w-xl">
                        {error && (
                            <div role="alert" className="mb-2 flex items-start gap-2 rounded-lg bg-red-500/10 px-3 py-2 text-[11px] leading-snug text-red-400">
                                <AlertCircle size={14} className="mt-0.5 shrink-0" />
                                <span>{error}</span>
                            </div>
                        )}
                        <div className="mb-2 flex items-center justify-between">
                            <span className="text-muted text-[11px]">Total fare · {passengerCount} {passengerCount === 1 ? "seat" : "seats"}</span>
                            <b className="text-foreground text-sm">{money(total + baggageTotal)}</b>
                        </div>
                        <button
                            type="submit"
                            form="trip-booking-form"
                            disabled={busy}
                            className="bg-primary text-background hover:bg-primary-hover flex min-h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {busy ? "Reserving your seats..." : "Reserve seats & continue"}
                            <LockKeyhole size={16} />
                        </button>
                        <p className="text-muted mt-2 flex items-center justify-center gap-1.5 text-[10px] leading-relaxed">
                            <ShieldCheck size={13} className="text-primary shrink-0" />
                            Secure checkout powered by Stripe. Seats are held for 5 minutes after reservation.
                        </p>
                    </div>
                </div>
            )}
        </aside>
    );
}
