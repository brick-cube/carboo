import { Search, Armchair, TicketCheck, ArrowUpRight } from "lucide-react";

const steps = [
    {
        number: "01",
        icon: Search,
        title: "Find your ride",
        description:
            "Explore available routes, compare departure times and find a journey that fits your plans.",
        detail: "Search your destination",
    },
    {
        number: "02",
        icon: Armchair,
        title: "Choose your seat",
        description:
            "Explore the seating layout and choose the spot that makes your journey comfortable.",
        detail: "Pick your preferred seat",
    },
    {
        number: "03",
        icon: TicketCheck,
        title: "Travel easy",
        description:
            "Complete your booking and keep your trip details handy. All that's left is to enjoy the journey.",
        detail: "You're ready to go",
    },
];

export function HowItWorks() {
    return (
        <section className="bg-background relative overflow-hidden rounded-2xl py-20 md:py-24">
            <div className="container mx-auto px-5 md:px-8 lg:px-10">
                {/* Heading */}
                <div className="mb-14 grid gap-8 md:mb-20 md:grid-cols-2 md:items-end">
                    <div>
                        <div className="mb-5 flex items-center gap-3">
                            <span className="bg-primary h-[2px] w-8" />

                            <span className="text-muted text-[10px] font-bold tracking-[0.22em] uppercase">
                                Less planning, more going
                            </span>
                        </div>

                        <h2 className="text-foreground max-w-xl text-[42px] leading-[1.04] font-semibold tracking-[-0.06em] md:text-6xl lg:text-[64px]">
                            Three steps.
                            <br />
                            <span className="text-primary">One easy journey.</span>
                        </h2>
                    </div>

                    <p className="text-muted max-w-md text-sm leading-7 md:justify-self-end md:text-[15px]">
                        Getting somewhere should feel simple from the very beginning. Find your
                        route, choose your seat and leave the rest to the journey.
                    </p>
                </div>

                {/* Steps */}
                <div className="grid gap-4 md:grid-cols-3">
                    {steps.map((step) => {
                        const Icon = step.icon;

                        return (
                            <article
                                key={step.number}
                                className="group border-border bg-surface hover:border-primary/70 relative flex min-h-[330px] flex-col overflow-hidden rounded-xl border p-7 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(0,0,0,0.25)] md:min-h-[370px] md:rounded-2xl md:p-9"
                            >
                                {/* Top */}
                                <div className="relative z-10 flex items-center justify-between">
                                    <span className="text-primary text-[12px] font-bold tracking-[0.15em]">
                                        STEP {step.number}
                                    </span>

                                    <div className="bg-primary/15 text-primary group-hover:bg-primary group-hover:text-background flex h-12 w-12 items-center justify-center rounded-lg transition-all duration-300 group-hover:rotate-[-8deg]">
                                        <Icon size={20} strokeWidth={1.7} />
                                    </div>
                                </div>

                                {/* Content */}
                                <div className="relative z-10 mt-auto pt-16">
                                    <h3 className="text-foreground text-[25px] font-semibold tracking-[-0.045em] md:text-[28px]">
                                        {step.title}
                                    </h3>

                                    <p className="text-muted mt-4 max-w-sm text-sm leading-7">
                                        {step.description}
                                    </p>

                                    <div className="border-border mt-8 flex items-center justify-between border-t pt-5">
                                        <span className="text-muted text-[10px] font-bold tracking-[0.12em] uppercase">
                                            {step.detail}
                                        </span>

                                        <span className="bg-primary/15 text-primary group-hover:bg-primary group-hover:text-background flex h-8 w-8 items-center justify-center rounded-lg transition-all duration-300 group-hover:translate-x-1">
                                            <ArrowUpRight size={15} />
                                        </span>
                                    </div>
                                </div>

                                {/* Background number */}
                                <span className="text-foreground/[0.035] pointer-events-none absolute -top-8 -right-3 text-[155px] leading-none font-bold tracking-[-0.12em]">
                                    {step.number}
                                </span>
                            </article>
                        );
                    })}
                </div>

                {/* Bottom detail */}
                <div className="mt-10 flex items-center gap-3">
                    <span className="bg-primary h-2 w-2 rounded-full" />
                    <p className="text-muted text-xs font-medium">
                        Simple booking. Comfortable journeys. More time for what matters.
                    </p>
                </div>
            </div>
        </section>
    );
}
