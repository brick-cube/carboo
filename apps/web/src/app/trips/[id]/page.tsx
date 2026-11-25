import TripDetail from "@/components/trips/details/TripDetail";

export const instant = false;

export default async function TripPage({
    params,
    searchParams,
}: {
    params: Promise<{ id: string }>;
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
    const [{ id }, query] = await Promise.all([
        params,
        searchParams,
    ]);

    const getValue = (value: string | string[] | undefined) =>
        Array.isArray(value) ? value[0] ?? "" : value ?? "";

    return (
        <TripDetail
            id={id}
            from={getValue(query.from) || "0"}
            to={getValue(query.to) || "1"}
            passengers={getValue(query.passengers) || "1"}
        />
    );
}