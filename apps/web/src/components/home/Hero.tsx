import { Check, Sparkles } from "lucide-react";
import { SearchPanel } from "@/components/home/SearchPanel";

export function Hero() {
    return (
        <section className="bg-background relative isolate min-h-[720px] overflow-hidden pt-12 md:min-h-[780px] md:pt-16">
            {/* Background image */}
            <div
                className="absolute inset-0 -z-20 bg-cover bg-center"
                style={{
                    backgroundImage: "url('/hero.png')",
                }}
            />

            {/* Dark image overlay */}
            <div className="bg-background/65 absolute inset-0 -z-10" />

            {/* Gradient for text readability */}
            <div className="from-background/90 via-background/60 to-background/25 absolute inset-0 -z-10 bg-gradient-to-r" />

            {/* Bottom gradient */}
            <div className="from-background/90 absolute inset-x-0 bottom-0 -z-10 h-64 bg-gradient-to-t to-transparent" />

            {/* Decorative circles */}
            <div className="pointer-events-none absolute -top-40 -right-36 -z-10 h-[520px] w-[520px] rounded-full border border-white/10 md:h-[680px] md:w-[680px]" />

            <div className="relative container mx-auto flex min-h-[640px] max-w-7xl flex-col justify-center px-5 pt-16 pb-12 md:min-h-[700px] md:px-8 md:pb-16 lg:px-10">
                {/* Eyebrow */}
                <div className="mb-8 flex flex-wrap items-center gap-3">
                    <div className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-black/30 px-4 py-2.5 shadow-lg backdrop-blur-xl">
                        <Sparkles size={14} className="text-primary" />

                        <span className="text-[10px] font-bold tracking-[0.16em] text-white uppercase">
                            A better way to travel
                        </span>
                    </div>

                    <span className="bg-primary h-1 w-1 rounded-full" />

                    <span className="text-xs font-medium text-white/75">
                        Comfortable rides across Canada
                    </span>
                </div>

                {/* Heading */}
                <div className="max-w-4xl">
                    <h1 className="text-[52px] leading-[0.98] font-semibold tracking-[-0.075em] text-white sm:text-6xl md:text-7xl lg:text-[92px]">
                        Make the miles
                        <br />
                        feel{" "}
                        <span className="text-primary relative inline-block">
                            easy.
                            <svg
                                className="absolute -bottom-2 left-0 w-full"
                                viewBox="0 0 190 12"
                                fill="none"
                                preserveAspectRatio="none"
                                aria-hidden="true"
                            >
                                <path
                                    d="M2 8C45 2 135 2 188 7"
                                    stroke="var(--color-primary-hover)"
                                    strokeWidth="3"
                                    strokeLinecap="round"
                                />
                            </svg>
                        </span>
                    </h1>

                    <p className="mt-7 max-w-xl text-sm leading-7 text-white/75 sm:text-base md:text-[17px] md:leading-8">
                        Thoughtful car and van trips between the places you want to be. Find your
                        route, choose your seat, and enjoy getting there.
                    </p>
                </div>

                {/* Search panel */}
                <div id="search" className="relative z-20 mt-10 w-full max-w-6xl scroll-mt-28">
                    <div className="border-primary rounded-xl border bg-white p-3 shadow-[0_20px_70px_rgba(0,0,0,0.4)] backdrop-blur-2xl md:rounded-2xl md:p-4">
                        <SearchPanel />
                    </div>
                </div>

                {/* Promises */}
                <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-3 md:gap-x-9">
                    {["Upfront fares", "Your seat, your choice", "Simple online booking"].map(
                        (item) => (
                            <span
                                key={item}
                                className="inline-flex items-center gap-2 text-[11px] font-medium text-white/85 md:text-xs"
                            >
                                <span className="bg-primary/15 text-primary flex h-4 w-4 items-center justify-center rounded-full">
                                    <Check size={11} strokeWidth={2.5} />
                                </span>
                                {item}
                            </span>
                        ),
                    )}
                </div>
            </div>
        </section>
    );
}
