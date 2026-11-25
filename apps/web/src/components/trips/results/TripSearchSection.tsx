import { ArrowUpRight } from "lucide-react";
import { SearchPanel } from "@/components/home/SearchPanel";

export function TripSearchSection() {
    return (
        <section
            aria-label="Update your trip search"
            className="border-border bg-surface rounded-xl border md:rounded-2xl"
        >
            <div className="border-border bg-background rounded-lg border p-3 md:p-4">
                <SearchPanel bgColorBlack={true} />
            </div>
        </section>
    );
}
