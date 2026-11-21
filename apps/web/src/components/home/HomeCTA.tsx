
import Link from "next/link";
import {
    ArrowUpRight,
    MoveRight,
    Sparkles,
} from "lucide-react";

export function HomeCTA() {
    return (
        <section className="bg-[#fffbea] pt-8">
            <div className="container mx-auto">
                <div className="group relative isolate overflow-hidden rounded-2xl bg-[#3d3217] px-7 py-14 md:rounded-3xl md:px-14 md:py-16 lg:px-20">

                    {/* Background decoration */}
                    <div className="pointer-events-none absolute -right-28 -top-44 -z-10 h-[420px] w-[420px] rounded-full border border-[#fffbea]/[0.09] md:h-[600px] md:w-[600px]" />

                    <div className="pointer-events-none absolute -right-12 -top-28 -z-10 h-[320px] w-[320px] rounded-full border border-[#fffbea]/[0.09] md:h-[460px] md:w-[460px]" />

                    <div className="pointer-events-none absolute -bottom-36 left-[35%] -z-10 h-[300px] w-[300px] rounded-full bg-[#ffcd18]/[0.06] blur-3xl" />

                    {/* Main content */}
                    <div className="relative z-10 flex flex-col justify-between gap-12 md:flex-row md:items-end">
                        <div className="max-w-2xl">

                            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#fffbea]/15 bg-[#fffbea]/[0.06] px-4 py-2">
                                <Sparkles
                                    size={13}
                                    className="text-[#ffcd18]"
                                />

                                <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#ffdf57]">
                                    Your next trip starts here
                                </span>
                            </div>

                            <h2 className="text-[43px] font-semibold leading-[1.04] tracking-[-0.065em] text-[#fffbea] md:text-6xl lg:text-[76px]">
                                Pick a place.
                                <br />
                                <span className="text-[#ffdf57]">
                                    Make the journey.
                                </span>
                            </h2>

                            <p className="mt-6 max-w-md text-sm leading-7 text-[#fffbea]/60 md:text-base">
                                A new destination, a familiar route or
                                somewhere in between. Your next journey
                                starts with a simple search.
                            </p>
                        </div>

                        {/* CTA */}
                        <Link
                            href="/trips"
                            className="group/button inline-flex h-[56px] shrink-0 items-center justify-center gap-7 rounded-full bg-[#ffcd18] px-6 text-[13px] font-bold text-[#3d3217] shadow-[0_8px_30px_rgba(255,205,24,0.12)] transition-all duration-300 hover:-translate-y-1 hover:bg-[#ffdf57] md:h-[62px] md:px-7"
                        >
                            Find a ride

                            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#3d3217] text-[#ffdf57] transition-transform duration-300 group-hover/button:rotate-45">
                                <ArrowUpRight size={17} />
                            </span>
                        </Link>
                    </div>

                    {/* Bottom strip */}
                    <div className="relative z-10 mt-14 flex flex-col gap-4 border-t border-[#fffbea]/15 pt-6 sm:flex-row sm:items-center sm:justify-between md:mt-20">
                        <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#fffbea]/40">
                            Good journeys begin with Carboo.
                        </span>

                        <div className="flex items-center gap-3 text-[#ffcd18]">
                            <span className="text-[10px] font-semibold uppercase tracking-[0.15em]">
                                Ready when you are
                            </span>

                            <MoveRight size={17} />
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
