
import {
    Search,
    Armchair,
    TicketCheck,
    ArrowUpRight,
} from "lucide-react";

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
        <section className="relative overflow-hidden bg-[#fffef5] py-20 md:py-24 rounded-2xl">
            <div className="container mx-auto px-5 md:px-8 lg:px-10">

                {/* Heading */}
                <div className="mb-14 grid gap-8 md:mb-20 md:grid-cols-2 md:items-end">
                    <div>
                        <div className="mb-5 flex items-center gap-3">
                            <span className="h-[2px] w-8 bg-[#c58b28]" />

                            <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#81734f]">
                                Less planning, more going
                            </span>
                        </div>

                        <h2 className="max-w-xl text-[42px] font-semibold leading-[1.04] tracking-[-0.06em] text-[#3d3217] md:text-6xl lg:text-[64px]">
                            Three steps.
                            <br />
                            <span className="text-[#b3a47b]">
                                One easy journey.
                            </span>
                        </h2>
                    </div>

                    <p className="max-w-md text-sm leading-7 text-[#81734f] md:justify-self-end md:text-[15px]">
                        Getting somewhere should feel simple from the
                        very beginning. Find your route, choose your
                        seat and leave the rest to the journey.
                    </p>
                </div>

                {/* Steps */}
                <div className="grid gap-4 md:grid-cols-3">
                    {steps.map((step, index) => {
                        const Icon = step.icon;

                        return (
                            <article
                                key={step.number}
                                className={`group relative flex min-h-[330px] flex-col overflow-hidden rounded-[24px] border border-[#eee4c5] p-7 transition-all duration-300 hover:-translate-y-1 hover:border-[#ffcd18] hover:shadow-[0_18px_40px_rgba(61,50,23,0.06)] md:min-h-[370px] md:p-9 ${
                                    index === 1
                                        ? "bg-[#fffbea]"
                                        : "bg-[#fffef5]"
                                }`}
                            >
                                {/* Top */}
                                <div className="relative z-10 flex items-center justify-between">
                                    <span className="text-[12px] font-bold tracking-[0.15em] text-[#c58b28]">
                                        STEP {step.number}
                                    </span>

                                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#ffdf57]/45 text-[#3d3217] transition-all duration-300 group-hover:rotate-[-8deg] group-hover:bg-[#ffcd18]">
                                        <Icon size={20} strokeWidth={1.7} />
                                    </div>
                                </div>

                                {/* Content */}
                                <div className="relative z-10 mt-auto pt-16">
                                    <h3 className="text-[25px] font-semibold tracking-[-0.045em] text-[#3d3217] md:text-[28px]">
                                        {step.title}
                                    </h3>

                                    <p className="mt-4 max-w-sm text-sm leading-7 text-[#81734f]">
                                        {step.description}
                                    </p>

                                    <div className="mt-8 flex items-center justify-between border-t border-[#eee4c5] pt-5">
                                        <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#81734f]">
                                            {step.detail}
                                        </span>

                                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#ffdf57]/45 text-[#3d3217] transition-all duration-300 group-hover:bg-[#ffcd18] group-hover:translate-x-1">
                                            <ArrowUpRight size={15} />
                                        </span>
                                    </div>
                                </div>

                                {/* Background number */}
                                <span className="pointer-events-none absolute -right-3 -top-8 text-[155px] font-bold leading-none tracking-[-0.12em] text-[#3d3217]/[0.035]">
                                    {step.number}
                                </span>
                            </article>
                        );
                    })}
                </div>

                {/* Bottom detail */}
                <div className="mt-10 flex items-center gap-3">
                    <span className="h-2 w-2 rounded-full bg-[#ffcd18]" />
                    <p className="text-xs font-medium text-[#81734f]">
                        Simple booking. Comfortable journeys. More time for what matters.
                    </p>
                </div>
            </div>
        </section>
    );
}
