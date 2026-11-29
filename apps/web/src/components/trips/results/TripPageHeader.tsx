import { ArrowRight, CalendarDays, Users } from "lucide-react";

export function TripPageHeader({
    from,
    to,
    date,
    passengers,
    resultCount,
}: {
    from: string;
    to: string;
    date: string;
    passengers: number;
    resultCount: number;
}) {
    const formattedDate = date
        ? new Intl.DateTimeFormat("en-CA", {
              dateStyle: "medium",
              timeZone: "UTC",
          }).format(new Date(`${date}T12:00:00Z`))
        : "Choose a date";

    return (
        <header className="border-border flex flex-col justify-between gap-5 border-b pb-6 md:flex-row md:items-end">
            <div className="min-w-0">
                <div className="mb-3 flex items-center gap-2">
                    <span className="bg-primary h-[2px] w-6" />
                    <span className="text-muted text-[9px] font-bold tracking-[0.2em] uppercase">
                        A better way to get there
                    </span>
                </div>

                <h1 className="text-foreground text-[34px] leading-none font-semibold tracking-[-0.06em] md:text-[46px]">
                    Find your kind of <span className="text-primary">ride.</span>
                </h1>

                <div className="text-muted mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs font-medium">
                    <span className="text-foreground">{from || "Any origin"}</span>
                    <ArrowRight size={13} className="text-primary" />
                    <span className="text-foreground">{to || "Any destination"}</span>

                    <span className="bg-border hidden h-1 w-1 rounded-full sm:block" />

                    <span className="inline-flex items-center gap-1.5">
                        <CalendarDays size={13} />
                        {formattedDate}
                    </span>

                    <span className="bg-border hidden h-1 w-1 rounded-full sm:block" />

                    <span className="inline-flex items-center gap-1.5">
                        <Users size={13} />
                        {passengers} {passengers === 1 ? "traveller" : "travellers"}
                    </span>
                    <span className="text-muted inline-flex items-center gap-1.5 whitespace-nowrap md:hidden">
                        <span className="text-primary font-bold tabular-nums">{String(resultCount).padStart(2, "0")}</span>
                        {resultCount === 1 ? "departure" : "departures"} available
                    </span>
                </div>
            </div>

            <div className="border-border bg-surface hidden w-fit items-center gap-3 rounded-lg border px-4 py-3 md:flex">
                <span className="text-primary text-2xl font-bold tracking-tight tabular-nums">
                    {String(resultCount).padStart(2, "0")}
                </span>
                <span className="text-muted text-[9px] leading-4 font-bold tracking-[0.13em] uppercase">
                    Available
                    <br />
                    {resultCount === 1 ? "departure" : "departures"}
                </span>
            </div>
        </header>
    );
}
