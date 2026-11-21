
import Link from "next/link";
import { ArrowUpRight, MoveRight } from "lucide-react";
import { PopularRoutes } from "@/components/home/PopularRoutes";

export function RoutesSection() {
    return (
        <section
            id="routes"
            className="relative overflow-hidden bg-[#fffbea] py-20 md:py-24"
        >
            <div className="container mx-auto px-5 md:px-8 lg:px-10">

                {/* Section heading */}
                <div className="mb-12 flex flex-col justify-between gap-8 md:mb-16 md:flex-row md:items-end">
                    <div className="max-w-2xl">
                        <div className="mb-5 flex items-center gap-3">
                            <span className="h-[2px] w-8 bg-[#c58b28]" />

                            <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#81734f]">
                                Find your next little escape
                            </span>
                        </div>

                        <h2 className="text-[42px] font-semibold leading-[1.02] tracking-[-0.065em] text-[#3d3217] md:text-6xl lg:text-[68px]">
                            Good routes.
                            <br />
                            <span className="text-[#b3a47b]">
                                Better journeys.
                            </span>
                        </h2>

                        <p className="mt-6 max-w-md text-sm leading-7 text-[#81734f] md:text-[15px]">
                            From familiar commutes to your next getaway,
                            discover routes that make getting there easier.
                        </p>
                    </div>

                    <Link
                        href="/trips"
                        className="group inline-flex w-fit items-center gap-3 rounded-full border border-[#eee4c5] bg-[#fffef5] py-3 pl-5 pr-4 text-xs font-bold text-[#3d3217] transition-all duration-300 hover:border-[#ffcd18] hover:bg-[#ffcd18]"
                    >
                        Explore all rides

                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#ffdf57] transition-transform duration-300 group-hover:rotate-45">
                            <ArrowUpRight size={15} />
                        </span>
                    </Link>
                </div>

                {/* Route cards */}
                <PopularRoutes />

                {/* Bottom note */}
                <div className="mt-10 flex flex-col justify-between gap-3 border-t border-[#eee4c5] pt-6 sm:flex-row sm:items-center">
                    <p className="text-xs text-[#81734f]">
                        Your next destination is closer than you think.
                    </p>

                    <Link
                        href="/trips"
                        className="group inline-flex items-center gap-2 text-xs font-bold text-[#3d3217]"
                    >
                        Find your next ride
                        <MoveRight
                            size={15}
                            className="transition-transform group-hover:translate-x-1"
                        />
                    </Link>
                </div>
            </div>
        </section>
    );
}
