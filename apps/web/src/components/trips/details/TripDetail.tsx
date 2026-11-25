"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import api from "@/lib/api";
import TripHeader from "./TripHeader";
import PassengerSelector from "./PassengerSelector";
import VehicleSeatMap from "./VehicleSeatMap";
import PassengerDetailsForm from "./PassengerDetailsForm";
import BookingSummary from "./BookingSummary";
import type { BaggageOption, Hold, Seat, Trip, TripDetailProps } from "./trip-detail.types";
import BaggageSelector from "./BaggageSelector";
import CheckoutRedirectScreen from "./CheckoutRedirectScreen";
import { formatCad } from "@/lib/currency";

export default function TripDetail({ id, from, to, passengers }: TripDetailProps) {
    const [trip, setTrip] = useState<Trip | null>(null),
        [selected, setSelected] = useState<string[]>([]);
    const [baggageOptions, setBaggageOptions] = useState<BaggageOption[]>([]);
    const [selectedBaggageId, setSelectedBaggageId] = useState("");
    const [baggageLoading, setBaggageLoading] = useState(true);
    const [baggageError, setBaggageError] = useState(false);
    const [passengerCount, setPassengerCount] = useState(
        Math.max(1, Math.min(8, Number(passengers) || 1)),
    );
    const [name, setName] = useState(""),
        [email, setEmail] = useState(""),
        [phone, setPhone] = useState("");
    const [hold, setHold] = useState<Hold | null>(null),
        [error, setError] = useState(""),
        [busy, setBusy] = useState(false);
    const fromIndex = Number(from),
        toIndex = Number(to);
    useEffect(() => {
        let active = true;
        setTrip(null);
        setError("");
        // Next already decodes dynamic route params. Leave the template ID's
        // colons literal here; Axios will encode percent signs in a pre-encoded ID again.
        api.get(`/public/trips/${id}`)
            .then((r) => {
                if (active) setTrip(r.data.data);
            })
            .catch(() => {
                if (active) setError("This ride is no longer available.");
            });
        setBaggageLoading(true);
        api.get("/public/baggage-options")
            .then((r) => {
                if (!active) return;
                const options = (r.data?.data?.options ?? []) as BaggageOption[];
                setBaggageOptions(options);
                setSelectedBaggageId(
                    options.find((option) => Number(option.price) === 0)?.id ??
                        options[0]?.id ??
                        "",
                );
                setBaggageError(false);
            })
            .catch(() => {
                if (active) setBaggageError(true);
            })
            .finally(() => {
                if (active) setBaggageLoading(false);
            });
        return () => {
            active = false;
        };
    }, [id]);
    useEffect(() => {
        if (!window.localStorage.getItem("carboo.accessToken")) return;
        let active = true;
        api.get("/auth/me")
            .then((response) => {
                if (!active) return;
                const user = response.data.data.user;
                setName((current) => current || user?.name || "");
                setEmail((current) => current || user?.email || "");
                setPhone((current) => current || user?.phone || "");
            })
            .catch(() => undefined);
        return () => {
            active = false;
        };
    }, []);
    useEffect(() => {
        if (!trip || hold) return;
        const interval = window.setInterval(() => {
            if (document.visibilityState !== "visible") return;
            api.get(`/public/trips/${id}`, {
                params: { _refresh: Date.now() },
            })
                .then((response) => {
                    const latest = response.data.data as Trip;
                    setTrip(latest);
                    if (latest.seatSegments) {
                        setSelected((current) =>
                            current.filter((seatId) => {
                                const segments = latest.seatSegments!.filter(
                                    (segment) =>
                                        segment.vehicleSeatId === seatId &&
                                        segment.segmentIndex >= fromIndex &&
                                        segment.segmentIndex < toIndex,
                                );
                                return (
                                    segments.length === toIndex - fromIndex &&
                                    segments.every(
                                        (segment) =>
                                            segment.status === "AVAILABLE" ||
                                            (segment.status === "LOCKED" &&
                                                !!segment.lock?.expiresAt &&
                                                new Date(segment.lock.expiresAt).getTime() <
                                                    Date.now()),
                                    )
                                );
                            }),
                        );
                    }
                })
                .catch(() => undefined);
        }, 15000);
        return () => window.clearInterval(interval);
    }, [id, Boolean(trip), Boolean(hold), fromIndex, toIndex]);
    const money = (n: number) => formatCad(n);
    const displaySeats: Seat[] = trip?.vehicle.seatConfiguration?.seats
        ? trip.vehicle.seatConfiguration.seats.map((configuredSeat) => {
              const vehicleSeat = trip.vehicle.seats.find(
                  (seat) => seat.seatNumber === configuredSeat.seatNumber,
              );
              return {
                  ...configuredSeat,
                  ...(vehicleSeat ? { id: vehicleSeat.id } : {}),
                  isBookable: Boolean(vehicleSeat?.isBookable && configuredSeat.isBookable),
                  isActive: configuredSeat.isActive && (vehicleSeat?.isActive ?? true),
              };
          })
        : (trip?.vehicle.seats ?? []);
    const fareFor = (seat: Seat) => {
        const f = trip?.fares.find(
            (x) =>
                x.fromStopIndex === fromIndex &&
                x.toStopIndex === toIndex &&
                (x.seatType === seat.seatType || x.seatType === null),
        );
        return f ? Number(f.amount) * Number(seat.priceMultiplier || 1) : 0;
    };
    const isAvailable = (seat: Seat) => {
        if (!seat.isActive || !seat.isBookable) return false;
        if (!trip?.seatSegments) return true;
        const seg = trip.seatSegments.filter(
            (s) =>
                s.vehicleSeatId === seat.id &&
                s.segmentIndex >= fromIndex &&
                s.segmentIndex < toIndex,
        );
        return (
            seg.length === toIndex - fromIndex &&
            seg.every(
                (s) =>
                    s.status === "AVAILABLE" ||
                    (s.status === "LOCKED" &&
                        !!s.lock?.expiresAt &&
                        new Date(s.lock.expiresAt).getTime() < Date.now()),
            )
        );
    };
    const availableSeats = displaySeats.filter(isAvailable);
    const selectedSeats = displaySeats.filter((s) => selected.includes(s.id));
    const total = selectedSeats.reduce((sum, s) => sum + fareFor(s), 0);
    const selectedBaggage =
        baggageOptions.find((option) => option.id === selectedBaggageId) ?? null;
    const baggagePricePerPassenger = Number(selectedBaggage?.price ?? 0);
    const baggageTotal = baggagePricePerPassenger * passengerCount;
    function changePassengerCount(n: number) {
        const next = Math.max(1, Math.min(n, availableSeats.length));
        setPassengerCount(next);
        setSelected((s) => s.slice(0, next));
    }
    function toggleSeat(seat: Seat) {
        if (!isAvailable(seat) || hold) return;

        setSelected((current) => {
            // Clicking an already selected seat deselects it.
            if (current.includes(seat.id)) {
                return current.filter((id) => id !== seat.id);
            }

            // Add a seat if passenger capacity has not been reached.
            if (current.length < passengerCount) {
                return [...current, seat.id];
            }

            // Otherwise replace the last selected seat.
            return [...current.slice(0, -1), seat.id];
        });
    }
    async function submitBooking(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setError("");
        if (!trip) return;
        if (selected.length !== passengerCount) {
            setError(`Please select ${passengerCount} seats to continue.`);
            return;
        }
        setBusy(true);
        try {
            let tripId = trip.kind === "trip" ? trip.id : "";
            if (!tripId) {
                const created = await api.post("/public/trips/materialize", {
                    templateId: trip.id,
                    date: trip.date,
                });
                tripId = created.data.data.id;
            }
            const result = await api.post("/public/bookings/hold", {
                tripId,
                seatIds: selected,
                fromStopIndex: fromIndex,
                toStopIndex: toIndex,
                ...(selectedBaggageId ? { baggageOptionId: selectedBaggageId } : {}),
                customerName: name,
                customerEmail: email,
                customerPhone: phone || undefined,
            });
            const createdHold = result.data.data as Hold;
            window.scrollTo({ top: 0, behavior: "auto" });
            setHold(createdHold);
            try {
                const checkout = await api.post(
                    `/public/bookings/${createdHold.bookingId}/checkout`,
                );
                window.location.assign(checkout.data.data.checkoutUrl);
            } catch (checkoutError: unknown) {
                setError(
                    getErrorMessage(
                        checkoutError,
                        "Secure payment could not be started. Your seat hold may have expired.",
                    ),
                );
            }
        } catch (e: unknown) {
            setError(getErrorMessage(e, "We couldn't reserve your seats. Please try again."));
        } finally {
            setBusy(false);
        }
    }
    async function pay() {
        if (!hold) return;
        setBusy(true);
        setError("");
        try {
            const result = await api.post(`/public/bookings/${hold.bookingId}/checkout`);
            window.location.assign(result.data.data.checkoutUrl);
        } catch (e: unknown) {
            setError(
                getErrorMessage(
                    e,
                    "Secure payment could not be started. Your seat hold may have expired.",
                ),
            );
        } finally {
            setBusy(false);
        }
    }
    if (error && !trip)
        return (
            <div className="mx-auto w-full max-w-4xl px-4 py-16 text-center sm:px-6">
                <p className="text-sm text-red-600">{error}</p>
                <Link href="/trips" className="btn-secondary mt-5 inline-flex">
                    Back to trips
                </Link>
            </div>
        );
    if (!trip)
        return (
            <div className="text-muted-foreground mx-auto w-full max-w-4xl px-4 py-16 text-center text-sm sm:px-6">
                Loading your journey...
            </div>
        );
    if (hold)
        return (
            <CheckoutRedirectScreen
                hold={hold}
                timeZone={trip.timeZone}
                busy={busy}
                error={error}
                onRetry={pay}
            />
        );
    return (
        <main className="mx-auto w-full max-w-7xl px-4 py-5 pb-12 sm:px-6 sm:py-7">
            {!hold && (
                <>
                    <Link
                        href="/trips"
                        className="text-muted hover:text-foreground mb-4 inline-flex items-center gap-2 text-[11px] font-medium transition-colors"
                    >
                        <ArrowLeft size={16} />
                        Back to available rides
                    </Link>
                    <TripHeader
                        trip={trip}
                        fromIndex={fromIndex}
                        toIndex={toIndex}
                        passengerCount={passengerCount}
                        availableSeatCount={availableSeats.length}
                    />
                </>
            )}
            <div
                className={`mt-4 items-start gap-4 ${hold ? "mx-auto max-w-xl" : "grid lg:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)minmax(0,1fr)] xl:gap-4"}`}
            >
                {!hold && (
                    <>
                        <div className="min-w-0">
                            <VehicleSeatMap
                                seats={displaySeats}
                                elements={trip.vehicle.seatConfiguration?.elements ?? []}
                                canvasWidth={trip.vehicle.seatConfiguration?.canvasWidth ?? 600}
                                canvasHeight={trip.vehicle.seatConfiguration?.canvasHeight ?? 400}
                                selected={selected}
                                passengerCount={passengerCount}
                                isAvailable={isAvailable}
                                fareFor={fareFor}
                                money={money}
                                disabled={!!hold}
                                onToggle={toggleSeat}
                            />
                        </div>
                        <div className="min-w-0 space-y-3">
                            <PassengerSelector
                                count={passengerCount}
                                max={availableSeats.length}
                                disabled={!!hold}
                                onChange={changePassengerCount}
                            />
                            <BaggageSelector
                                options={baggageOptions}
                                selectedId={selectedBaggageId}
                                loading={baggageLoading}
                                error={baggageError ? "Baggage options unavailable" : undefined}
                                disabled={!!hold}
                                onChange={setSelectedBaggageId}
                            />
                            <PassengerDetailsForm
                                name={name}
                                email={email}
                                phone={phone}
                                disabled={!!hold}
                                onNameChange={setName}
                                onEmailChange={setEmail}
                                onPhoneChange={setPhone}
                                onSubmit={submitBooking}
                            />
                        </div>
                    </>
                )}
                <div
                    className={`min-w-0 ${hold ? "" : "lg:col-span-2 xl:sticky xl:top-20 xl:col-span-1"}`}
                >
                    <BookingSummary
                        trip={trip}
                        fromIndex={fromIndex}
                        toIndex={toIndex}
                        passengerCount={passengerCount}
                        selectedSeats={selectedSeats}
                        total={total}
                        baggageOption={selectedBaggage}
                        baggageTotal={baggageTotal}
                        hold={hold}
                        busy={busy}
                        error={error}
                        onPay={pay}
                    />
                </div>
            </div>
        </main>
    );
}

function getErrorMessage(error: unknown, fallback: string) {
    if (typeof error === "object" && error !== null && "response" in error) {
        const response = (error as { response?: { data?: { error?: { message?: string } } } })
            .response;
        if (response?.data?.error?.message) return response.data.error.message;
    }
    return error instanceof Error ? error.message : fallback;
}
