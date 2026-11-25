export type Ride = {
    id: string;
    kind: "trip" | "template";
    routeId: string;
    routeName: string;
    vehicleName: string;
    vehicleType: string | null;
    vehicleImage?: string | null;
    startsAt: string;
    endsAt: string;
    timeZone: string;
    fromStop: string;
    toStop: string;
    fromStopIndex: number;
    toStopIndex: number;
    fare: number;
    currency: string;
    availableSeats: number;
};

export type TripFilters = {
    sort: string;
    timeFilter: string;
    maxFare: string;
};
