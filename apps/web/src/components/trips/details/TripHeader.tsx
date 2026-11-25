import { CalendarDays, CarFront, Clock3, Users } from "lucide-react";
import type { Trip } from "./trip-detail.types";

type Props = {
    trip: Trip;
    fromIndex: number;
    toIndex: number;
    passengerCount: number;
    availableSeatCount: number;
};

export default function TripHeader({
    trip,
    fromIndex,
    toIndex,
    passengerCount,
    availableSeatCount,
}: Props) {
    const date = trip.startsAt
        ? new Intl.DateTimeFormat("en-CA", { dateStyle: "medium", timeZone: trip.timeZone }).format(
              new Date(trip.startsAt),
          )
        : (trip.date ?? "");
    const time = (value?: string, fallback?: string) =>
        value
            ? new Intl.DateTimeFormat("en-CA", {
                  hour: "numeric",
                  minute: "2-digit",
                  timeZone: trip.timeZone,
              }).format(new Date(value))
            : (fallback ?? "");
    const departure = time(trip.startsAt, trip.departureTime);
    const arrival = time(trip.endsAt, trip.arrivalTime);
    const image = Array.isArray(trip.vehicle.images)
        ? trip.vehicle.images.find((item): item is string => typeof item === "string")
        : undefined;

    return (
        <section className="surface overflow-hidden rounded-2xl">
            <div className="grid gap-4 p-4 sm:grid-cols-[minmax(0,1fr)_190px] sm:items-center sm:p-5">
                <div className="min-w-0">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                        <span className="bg-primary/10 text-primary rounded-full px-2.5 py-1 text-[9px] font-bold tracking-[0.12em] uppercase">
                            {trip.kind === "template" ? "Recurring service" : "Scheduled trip"}
                        </span>
                        <span className="text-muted text-[11px]">{trip.route.name}</span>
                    </div>
                    <h1 className="text-foreground text-[25px] leading-tight font-semibold tracking-[-0.055em] sm:text-[30px]">
                        {trip.stops[fromIndex]?.name ?? "Starting point"}
                        <span className="text-primary mx-2">→</span>
                        {trip.stops[toIndex]?.name ?? "Destination"}
                    </h1>
                    <div className="text-muted mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-[12px]">
                        <span className="inline-flex items-center gap-1.5">
                            <CalendarDays size={13} className="text-primary" />
                            {date}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                            <Clock3 size={13} className="text-primary" />
                            {departure} – {arrival}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                            <Users size={13} className="text-primary" />
                            {passengerCount} {passengerCount === 1 ? "traveller" : "travellers"}
                        </span>
                        <span className="text-primary font-semibold">
                            {availableSeatCount} seats available
                        </span>
                    </div>
                </div>

                <div className="relative h-[82px] overflow-hidden rounded-xl bg-gradient-to-r from-[#29271f] via-[#47412d] to-[#a78016] sm:h-[92px]">
                    {image ? (
                        <img
                            src={image}
                            alt={`${trip.vehicle.name} vehicle`}
                            className="absolute inset-0 h-full w-full object-cover"
                        />
                    ) : (
                        <div className="absolute inset-0 grid place-items-center text-white/55">
                            <CarFront size={32} strokeWidth={1.4} />
                        </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-r from-black/55 to-black/10" />
                    <div className="absolute inset-y-0 left-0 flex min-w-0 flex-col justify-center px-3 text-white">
                        <span className="truncate text-xs font-bold">{trip.vehicle.name}</span>
                        <span className="mt-1 text-[10px] text-white/75">
                            {trip.vehicle.vehicleType ?? "Car or van"} · {trip.vehicle.seats.length}{" "}
                            seats
                        </span>
                    </div>
                </div>
            </div>
        </section>
    );
}
