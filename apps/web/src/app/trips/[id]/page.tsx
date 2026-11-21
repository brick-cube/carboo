import { TripDetail } from "@/components/TripDetail";
export default async function TripPage({
    params,
    searchParams,
}: {
    params: Promise<{ id: string }>;
    searchParams: Promise<Record<string, string | undefined>>;
}) {
    const [{ id }, query] = await Promise.all([params, searchParams]);
    return (
        <TripDetail
            id={decodeURIComponent(id)}
            from={query.from ?? "0"}
            to={query.to ?? "1"}
            passengers={query.passengers ?? "1"}
        />
    );
}
