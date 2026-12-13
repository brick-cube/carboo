export type Seat = {
    id: string;
    seatNumber: string;
    label: string | null;
    seatType: string;
    x: number;
    y: number;
    width: number;
    height: number;
    rotation: number;
    priceMultiplier: number;
    isBookable: boolean;
    isActive: boolean;
};
export type BaggageOption = {
    id: string;
    weightKg: number | string;
    price: number | string;
    currency: string;
};
export type Trip = {
    id: string;
    kind: "trip" | "template";
    date?: string;
    timeZone: string;
    startsAt?: string;
    endsAt?: string;
    departureTime?: string;
    arrivalTime?: string;
    route: { id: string; name: string };
    vehicle: {
        name: string;
        vehicleType: string | null;
        images?: unknown;
        seatConfiguration?: {
            canvasWidth: number;
            canvasHeight: number;
            elements: Array<{
                id: string;
                type:
                    | "AISLE"
                    | "DOOR"
                    | "STAIRCASE"
                    | "DRIVER_AREA"
                    | "WHEEL"
                    | "WINDOW"
                    | "TABLE"
                    | "OTHER";
                label: string | null;
                x: number;
                y: number;
                width: number;
                height: number;
                rotation: number;
                metadata?: unknown;
            }>;
            seats: Seat[];
        } | null;
        seats: Seat[];
    };
    stops: {
        stopIndex: number;
        name: string;
        pickupLocations: string[];
        pickupSchedules?: Array<{
            location?: string;
            arrivalOffsetMinutes?: number;
            departureOffsetMinutes?: number;
        }>;
        arrivalOffsetMinutes?: number | null;
        departureOffsetMinutes?: number | null;
        scheduledArrivalAt?: string | null;
        scheduledDepartureAt?: string | null;
    }[];
    fares: {
        fromStopIndex: number;
        toStopIndex: number;
        amount: number | string;
        currency: string;
        seatType: string | null;
    }[];
    seatSegments?: {
        vehicleSeatId: string;
        segmentIndex: number;
        status: string;
        lock?: { expiresAt: string } | null;
    }[];
};
export type Hold = {
    bookingId: string;
    bookingCode: string;
    expiresAt: string;
    subtotal: string | number;
    currency: string;
    baggageWeightKg?: number | string;
    baggagePricePerPassenger?: number | string;
    baggageTotal?: number | string;
    totalAmount?: number | string;
};
export type TripDetailProps = { id: string; from: string; to: string; passengers: string };
export const formatSeatType = (v: string) =>
    v
        .toLowerCase()
        .replace(/[_-]/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());
