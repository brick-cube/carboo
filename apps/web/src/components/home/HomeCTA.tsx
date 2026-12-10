import Link from "next/link";
import { ArrowUpRight, MoveRight, Sparkles } from "lucide-react";

export function HomeCTA() {
    return (
        <section className="bg-background px-5 pt-8 md:px-8 lg:px-10">
            <div className="container mx-auto max-w-7xl">
                <div className="group border-border bg-surface relative isolate overflow-hidden rounded-xl border px-7 py-14 md:rounded-2xl md:px-12 md:py-16 lg:px-16">
                    {/* Background decoration */}
                    <div className="border-primary/10 pointer-events-none absolute -top-48 -right-32 -z-10 h-[420px] w-[420px] rounded-full border md:h-[580px] md:w-[580px]" />

                    <div className="border-primary/[0.07] pointer-events-none absolute -top-28 -right-12 -z-10 h-[300px] w-[300px] rounded-full border md:h-[440px] md:w-[440px]" />

                    <div className="bg-primary/[0.07] pointer-events-none absolute -bottom-40 left-[35%] -z-10 h-[320px] w-[320px] rounded-full blur-[100px]" />

                    {/* Main content */}
                    <div className="relative z-10 flex flex-col justify-between gap-12 md:flex-row md:items-end">
                        <div className="max-w-2xl">
                            <div className="border-primary/20 bg-primary/[0.07] mb-7 inline-flex items-center gap-2 rounded-md border px-3.5 py-2">
                                <Sparkles size={13} className="text-primary" />

                                <span className="text-primary text-[10px] font-bold tracking-[0.18em] uppercase">
                                    Your next trip starts here
                                </span>
                            </div>

                            <h2 className="text-foreground text-[43px] leading-[1.04] font-semibold tracking-[-0.065em] md:text-6xl lg:text-[76px]">
                                Pick a place.
                                <br />
                                <span className="text-primary">Make the journey.</span>
                            </h2>

                            <p className="text-muted mt-6 max-w-md text-sm leading-7 md:text-base">
                                A new destination, a familiar route or somewhere in between. Your
                                next journey starts with a simple search.
                            </p>
                        </div>

                        {/* CTA */}
                        <Link
                            href="/trips"
                            className="brand-yellow-cta bg-primary text-background hover:bg-primary-hover inline-flex h-[54px] shrink-0 items-center justify-center gap-7 rounded-lg px-6 text-[13px] font-bold shadow-[0_8px_30px_rgba(255,205,24,0.10)] transition-all duration-300 hover:-translate-y-1 md:h-[58px] md:px-7"
                        >
                            Find a ride
                            <span className="bg-background text-primary flex h-8 w-8 items-center justify-center rounded-md transition-transform duration-300 group-hover/button:rotate-45">
                                <ArrowUpRight size={17} />
                            </span>
                        </Link>
                    </div>

                    {/* Bottom strip */}
                    <div className="border-border relative z-10 mt-14 flex flex-col gap-4 border-t pt-6 sm:flex-row sm:items-center sm:justify-between md:mt-20">
                        <span className="text-muted/70 text-[10px] font-semibold tracking-[0.16em] uppercase">
                            Good journeys begin with M Fly.
                        </span>

                        <div className="text-primary flex items-center gap-3">
                            <span className="text-[10px] font-semibold tracking-[0.15em] uppercase">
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
