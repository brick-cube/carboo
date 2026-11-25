import Link from "next/link";
import { ArrowUpRight, MoveRight } from "lucide-react";
import { PopularRoutes } from "@/components/home/PopularRoutes";

export function RoutesSection() {
    return (
        <section id="routes" className="bg-background relative overflow-hidden py-20 md:py-24">
            <div className="container mx-auto px-5 md:px-8 lg:px-10">
                <div className="mb-12 flex flex-col justify-between gap-8 md:mb-16 md:flex-row md:items-end">
                    <div className="max-w-2xl">
                        <div className="mb-5 flex items-center gap-3">
                            <span className="bg-primary h-[2px] w-8" />
                            <span className="text-muted text-[10px] font-bold tracking-[0.22em] uppercase">
                                Find your next little escape
                            </span>
                        </div>

                        <h2 className="text-foreground text-[42px] leading-[1.02] font-semibold tracking-[-0.065em] md:text-6xl lg:text-[68px]">
                            Good routes.
                            <br />
                            <span className="text-primary">Better journeys.</span>
                        </h2>

                        <p className="text-muted mt-6 max-w-md text-sm leading-7 md:text-[15px]">
                            From familiar commutes to your next getaway, discover routes that make
                            getting there easier.
                        </p>
                    </div>

                    <Link
                        href="/trips"
                        className="group border-border bg-surface text-foreground hover:border-primary hover:bg-primary hover:text-background inline-flex w-fit items-center gap-3 rounded-lg border px-5 py-3 text-xs font-bold transition-all duration-300"
                    >
                        Explore all rides
                        <span className="bg-primary text-background flex h-7 w-7 items-center justify-center rounded-md transition-transform duration-300 group-hover:rotate-45">
                            <ArrowUpRight size={15} />
                        </span>
                    </Link>
                </div>

                <PopularRoutes />

                <div className="border-border mt-10 flex flex-col justify-between gap-3 border-t pt-6 sm:flex-row sm:items-center">
                    <p className="text-muted text-xs">
                        Your next destination is closer than you think.
                    </p>

                    <Link
                        href="/trips"
                        className="group text-foreground hover:text-primary inline-flex items-center gap-2 text-xs font-bold transition-colors"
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
