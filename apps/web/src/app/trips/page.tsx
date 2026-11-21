import { Suspense } from "react";
import { TripResults } from "@/components/TripResults";

type TripsPageProps = {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
};

async function TripsContent({ searchParams }: TripsPageProps) {
    const query = await searchParams;

    const values = Object.fromEntries(
        Object.entries(query).map(([key, value]) => [
            key,
            Array.isArray(value) ? (value[0] ?? "") : (value ?? ""),
        ]),
    );

    return <TripResults initial={values} />;
}

export default function TripsPage(props: TripsPageProps) {
    return (
        <Suspense
            fallback={
                <div className="container" style={{ padding: 70 }}>
                    Finding rides…
                </div>
            }
        >
            <TripsContent searchParams={props.searchParams} />
        </Suspense>
    );
}
