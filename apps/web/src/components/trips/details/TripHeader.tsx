import { ArrowRight, CalendarDays, CarFront, Clock3, Users } from "lucide-react";
import type { Trip } from "./trip-detail.types";
import { getTripSegmentTimes } from "./trip-times";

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
    const segmentTimes = getTripSegmentTimes(trip, fromIndex, toIndex);
    const departureTimestamp = segmentTimes.startsAt?.toISOString();
    const arrivalTimestamp = segmentTimes.endsAt?.toISOString();
    const date = departureTimestamp
        ? new Intl.DateTimeFormat("en-CA", { dateStyle: "medium", timeZone: trip.timeZone }).format(
              new Date(departureTimestamp),
          )
        : (trip.date ?? "");
    const time = (value?: string, fallback?: string) => {
        const raw = value ?? fallback;
        if (!raw) return "";
        const clockMatch = /^(\d{1,2}):(\d{2})$/.exec(raw);
        const date = clockMatch
            ? new Date(Date.UTC(2000, 0, 1, Number(clockMatch[1]), Number(clockMatch[2])))
            : new Date(raw);
        return new Intl.DateTimeFormat("en-US", {
            hour: "numeric",
            minute: "2-digit",
            hour12: true,
            timeZone: clockMatch ? "UTC" : trip.timeZone,
        }).format(date);
    };
    const departure = time(departureTimestamp, trip.departureTime);
    const arrival = time(arrivalTimestamp, trip.arrivalTime);
    const image = Array.isArray(trip.vehicle.images)
        ? trip.vehicle.images.find((item): item is string => typeof item === "string")
        : undefined;

    return (
        <section className="surface overflow-hidden rounded-2xl">
            <div className="grid grid-cols-[minmax(0,1fr)_64px] items-center gap-3 p-3 sm:grid-cols-[minmax(0,1fr)_170px] sm:gap-4 sm:p-5">
                <div className="min-w-0">
                    <div className="mb-1.5 flex min-w-0 flex-wrap items-center gap-1.5 sm:mb-2 sm:gap-2">
                        <span className="bg-primary/10 text-primary rounded-full px-2 py-0.5 text-[8px] font-bold tracking-[0.1em] uppercase sm:px-2.5 sm:py-1 sm:text-[9px] sm:tracking-[0.12em]">
                            {trip.kind === "template" ? "Recurring service" : "Scheduled trip"}
                        </span>
                        <span className="text-muted truncate text-[10px] sm:text-[11px]">{trip.route.name}</span>
                    </div>
                    <h1 className="text-foreground flex min-w-0 items-center gap-1.5 text-[17px] leading-tight font-semibold tracking-[-0.04em] sm:gap-2 sm:text-[27px] sm:tracking-[-0.055em]">
                        <span className="min-w-0 max-w-[45%] truncate">{trip.stops[fromIndex]?.name ?? "Starting point"}</span>
                        <ArrowRight size={15} className="text-primary shrink-0 sm:size-[20px]" aria-hidden="true" />
                        <span className="min-w-0 max-w-[45%] truncate">{trip.stops[toIndex]?.name ?? "Destination"}</span>
                    </h1>
                    <div className="text-muted mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] sm:mt-2.5 sm:gap-x-4 sm:gap-y-2 sm:text-[12px]">
                        <span className="inline-flex items-center gap-1">
                            <CalendarDays size={12} className="text-primary sm:size-[13px]" />
                            {date}
                        </span>
                        <span className="inline-flex items-center gap-1">
                            <Clock3 size={12} className="text-primary sm:size-[13px]" />
                            {departure} – {arrival}
                        </span>
                        <span className="inline-flex items-center gap-1">
                            <Users size={12} className="text-primary sm:size-[13px]" />
                            {passengerCount} {passengerCount === 1 ? "traveller" : "travellers"}
                        </span>
                        <span className="text-primary font-semibold sm:w-auto">
                            {availableSeatCount} seats available
                        </span>
                    </div>
                </div>

                <div className="relative h-[54px] w-16 overflow-hidden rounded-lg bg-gradient-to-r from-[#29271f] via-[#47412d] to-[#a78016] sm:h-[88px] sm:w-full sm:rounded-xl">
                    {image ? (
                        <img
                            src={image}
                            alt={`${trip.vehicle.name} vehicle`}
                            className="absolute inset-0 h-full w-full object-cover"
                        />
                    ) : (
                        <div className="absolute inset-0 grid place-items-center text-white/55">
                            <CarFront size={24} strokeWidth={1.4} className="sm:size-8" />
                        </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-r from-black/55 to-black/10" />
                    <div className="absolute inset-x-0 bottom-0 min-w-0 bg-gradient-to-t from-black/80 to-transparent px-1.5 pb-1 pt-3 text-white sm:inset-y-0 sm:flex sm:flex-col sm:justify-center sm:bg-transparent sm:px-3 sm:pb-0 sm:pt-0">
                        <span className="hidden truncate text-xs font-bold sm:block">{trip.vehicle.name}</span>
                        <span className="hidden mt-1 text-[10px] text-white/75 sm:block">
                            {trip.vehicle.vehicleType ?? "Car or van"} · {trip.vehicle.seats.length}{" "}
                            seats
                        </span>
                    </div>
                </div>
            </div>
        </section>
    );
}
