import { AlertCircle, ArrowRight, Search } from "lucide-react";
import { SearchPanel } from "@/components/home/SearchPanel";

type Props = {
    type: "loading" | "error" | "empty" | "prompt";
    error?: string;
};

export function TripResultsState({ type, error }: Props) {
    if (type === "loading") {
        return (
            <div className="grid gap-4">
                {[1, 2, 3].map((item) => (
                    <div
                        key={item}
                        className="border-border bg-surface animate-pulse rounded-xl border p-7 md:rounded-2xl"
                    >
                        <div className="bg-surface-light h-5 w-32 rounded" />
                        <div className="mt-8 flex items-center justify-between gap-5">
                            <div className="space-y-3">
                                <div className="bg-surface-light h-8 w-28 rounded" />
                                <div className="bg-surface-light h-3 w-24 rounded" />
                            </div>
                            <div className="bg-border h-px flex-1" />
                            <div className="space-y-3">
                                <div className="bg-surface-light h-8 w-28 rounded" />
                                <div className="bg-surface-light h-3 w-24 rounded" />
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        );
    }

    if (type === "error") {
        return (
            <div className="border-border bg-surface rounded-xl border px-6 py-16 text-center md:rounded-2xl">
                <div className="bg-primary/10 text-primary mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-xl">
                    <AlertCircle size={24} />
                </div>

                <h3 className="text-foreground text-xl font-semibold tracking-tight">
                    We hit a small bump
                </h3>

                <p className="text-muted mx-auto mt-3 max-w-md text-sm leading-7">
                    {"We couldn't load departures right now."}
                </p>

                <p className="text-muted mt-5 text-xs">Please try searching again in a moment.</p>
            </div>
        );
    }

    if (type === "prompt") {
        return (
            <div className="border-border bg-surface rounded-xl border px-5 py-12 md:rounded-2xl md:px-8 md:py-16">
                <div className="mx-auto max-w-lg text-center">
                    <div className="bg-primary/10 text-primary mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-xl">
                        <Search size={23} />
                    </div>
                    <span className="text-primary text-[10px] font-bold tracking-[0.2em] uppercase">
                        Start with your route
                    </span>
                    <h3 className="text-foreground mt-3 text-2xl font-semibold tracking-[-0.045em] md:text-3xl">
                        Where would you like to go?
                    </h3>
                    <p className="text-muted mt-3 text-sm leading-7">
                        Search for a departure city, destination, and travel date to see available
                        rides.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="border-border bg-surface rounded-xl border px-5 py-12 md:rounded-2xl md:px-8 md:py-16">
            <div className="mx-auto max-w-lg text-center">
                <div className="bg-primary/10 text-primary mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-xl">
                    <Search size={23} />
                </div>

                <span className="text-primary text-[10px] font-bold tracking-[0.2em] uppercase">
                    No matching departures
                </span>

                <h3 className="text-foreground mt-3 text-2xl font-semibold tracking-[-0.045em] md:text-3xl">
                    No rides found for this search.
                </h3>

                <p className="text-muted mt-3 text-sm leading-7">
                    Try another date or adjust your search. We check both scheduled trips and
                    recurring services.
                </p>
            </div>
        </div>
    );
}
