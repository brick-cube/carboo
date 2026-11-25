import Link from "next/link";
import { ArrowUpRight, CarFront, Clock3, MapPin, Users } from "lucide-react";
import type { Ride } from "./types";

export function RideCard({ ride, passengers }: { ride: Ride; passengers: number }) {
    const duration = Math.max(
        1,
        Math.round((new Date(ride.endsAt).getTime() - new Date(ride.startsAt).getTime()) / 3600000),
    );

    const formatTime = (value: string) =>
        new Intl.DateTimeFormat("en-CA", {
            hour: "numeric",
            minute: "2-digit",
            timeZone: ride.timeZone,
        }).format(new Date(value));

    // Always display CAD.
    const cadFormatter = new Intl.NumberFormat("en-CA", {
        style: "currency",
        currency: "CAD",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });

    const price = cadFormatter.format(ride.fare);
    const totalPrice = cadFormatter.format(ride.fare * passengers);

    const isRecurring = ride.kind === "template";

    return (
        <article className="group border-border bg-surface hover:border-primary/60 overflow-hidden rounded-xl border transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(0,0,0,0.13)] md:rounded-2xl">
            <div className="grid grid-cols-[76px_minmax(0,1fr)] gap-3 p-3 sm:grid-cols-[100px_minmax(0,1fr)] sm:gap-4 sm:p-4 lg:grid-cols-[112px_minmax(0,1fr)_180px]">
                <div className="relative h-[88px] self-start overflow-hidden rounded-lg bg-gradient-to-br from-[#29271f] via-[#47412d] to-[#c7a128] sm:h-[96px] lg:h-[102px]">
                    {ride.vehicleImage ? (
                        <img
                            src={ride.vehicleImage}
                            alt={`${ride.vehicleName} vehicle`}
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                    ) : (
                        <div className="flex h-full items-center justify-center text-white/55">
                            <CarFront size={34} strokeWidth={1.4} />
                        </div>
                    )}
                </div>

                <div className="min-w-0 self-center">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span
                            className={`inline-flex items-center gap-1.5 text-[8px] font-bold tracking-[0.11em] sm:text-[9px] ${
                                isRecurring ? "text-primary" : "text-muted"
                            }`}
                        >
                            <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                    isRecurring ? "bg-primary" : "bg-muted"
                                }`}
                            />
                            {isRecurring ? "RECURRING SERVICE" : "SCHEDULED TRIP"}
                        </span>

                        <span className="text-muted inline-flex items-center gap-1 text-[9px]">
                            <CarFront size={12} />
                            {ride.vehicleType ?? "Car or van"}
                        </span>
                    </div>

                    <p className="text-foreground mt-1 truncate text-xs font-semibold sm:text-sm">
                        {ride.vehicleName}
                    </p>

                    <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:mt-2.5 sm:gap-3">
                        <div className="min-w-0">
                            <b className="text-foreground block text-base leading-tight tracking-[-0.04em] sm:text-lg">
                                {formatTime(ride.startsAt)}
                            </b>
                            <span className="text-muted block truncate text-[10px]">
                                {ride.fromStop}
                            </span>
                        </div>

                        <div className="text-primary flex min-w-[60px] flex-col items-center gap-1">
                            <span className="text-muted text-[12px] font-semibold">
                                {duration}h
                            </span>

                            <div className="flex w-full items-center">
                                <i className="border-primary h-3 w-3 rounded-full border" />
                                <span className="border-muted/50 relative mx-1 h-px flex-1 border-t border-dashed">
                                    <MapPin
                                        size={16}
                                        className="bg-surface text-primary absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
                                    />
                                </span>
                                <i className="bg-primary h-3 w-3 rounded-full" />
                            </div>
                        </div>

                        <div className="min-w-0 text-right">
                            <b className="text-foreground block text-base leading-tight tracking-[-0.04em] sm:text-lg">
                                {formatTime(ride.endsAt)}
                            </b>
                            <span className="text-muted block truncate text-[10px]">
                                {ride.toStop}
                            </span>
                        </div>
                    </div>

                    <div className="border-border text-muted mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 border-t pt-2 text-[12px] sm:gap-x-4">
                        <span className="inline-flex items-center gap-1">
                            <Clock3 size={11} className="text-primary" />
                            {duration}h journey
                        </span>

                        <span className="inline-flex items-center gap-1">
                            <Users size={11} className="text-primary" />
                            {ride.availableSeats} seats
                        </span>

                        <span className="hidden truncate sm:inline">{ride.routeName}</span>
                    </div>
                </div>

                {/* Fare and booking */}
                <div className="border-border lg:bg-surface-light col-span-2 flex items-center justify-between gap-3 rounded-lg border-t pt-3 lg:col-span-1 lg:flex-col lg:items-stretch lg:justify-center lg:border-t-0 lg:border-l lg:px-4 lg:pt-0">
                    <div className="min-w-0">
                        <span className="text-muted text-[8px] font-bold tracking-[0.12em] uppercase">
                            Fare / passenger
                        </span>

                        <p className="text-foreground mt-0.5 text-xl leading-none font-bold tracking-[-0.05em]">
                            {price}
                        </p>

                        <p className="text-muted mt-1 text-[10px]">
                            {passengers} {passengers === 1 ? "traveller" : "travellers"}
                        </p>

                        {passengers > 1 && (
                            <div className="mt-2 flex items-center gap-4">
                                <span className="text-muted text-[12px]">Total fare:</span>
                                <p className="text-primary text-sm font-bold">{totalPrice}</p>
                            </div>
                        )}
                    </div>

                    <div className="flex flex-col items-end lg:items-stretch">
                        <Link
                            href={`/trips/${encodeURIComponent(ride.id)}?from=${ride.fromStopIndex}&to=${ride.toStopIndex}&passengers=${passengers}`}
                            className="group/button bg-primary text-background hover:bg-primary-hover flex h-9 items-center justify-center gap-2 rounded-lg px-3 text-[10px] font-bold transition sm:h-10 sm:text-xs lg:w-full"
                        >
                            Choose ride
                            <ArrowUpRight
                                size={14}
                                className="transition-transform group-hover/button:translate-x-0.5"
                            />
                        </Link>

                        <p className="text-muted mt-1.5 hidden text-center text-[8px] lg:block">
                            Secure checkout · 5-minute seat hold
                        </p>
                    </div>
                </div>
            </div>
        </article>
    );
}
