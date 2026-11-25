import { Suspense } from "react";
import { TripResults } from "@/components/trips/TripResults";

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
                <main className="bg-background min-h-screen px-5 py-20">
                    <div className="container mx-auto max-w-7xl">
                        <div className="animate-pulse space-y-5">
                            <div className="bg-surface-light h-4 w-32 rounded" />
                            <div className="bg-surface h-12 w-80 max-w-full rounded" />
                            <div className="bg-surface h-32 rounded-xl" />
                            <div className="bg-surface h-64 rounded-xl" />
                        </div>
                    </div>
                </main>
            }
        >
            <TripsContent searchParams={props.searchParams} />
        </Suspense>
    );
}
