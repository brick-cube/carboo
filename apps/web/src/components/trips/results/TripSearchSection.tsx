import { SearchPanel } from "@/components/home/SearchPanel";

export function TripSearchSection({
    initial,
}: {
    initial: { from?: string; to?: string; date?: string; passengers?: string };
}) {
    return (
        <section
            aria-label="Update your trip search"
            className="border-border bg-surface rounded-xl border md:rounded-2xl"
        >
            <div className="border-border bg-background rounded-lg border p-3 md:p-4">
                <SearchPanel bgColorBlack={true} initialSearch={initial} />
            </div>
        </section>
    );
}
