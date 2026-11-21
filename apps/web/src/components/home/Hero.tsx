import { Check, ArrowDown, Sparkles } from "lucide-react";
import { SearchPanel } from "@/components/home/SearchPanel";

export function Hero() {
    return (
        <section className="relative isolate min-h-[720px] overflow-hidden bg-[#3d3217] pt-12 md:min-h-[780px] md:pt-16">
            {/* Background image */}
            <div
                className="absolute inset-0 -z-20 bg-cover bg-center"
                style={{
                    backgroundImage: "url('/hero.png')",
                }}
            />

            {/* Image overlay */}
            <div className="absolute inset-0 -z-10 bg-[#3d3217]/55" />

            {/* Gradient for text readability */}
            <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#3d3217]/85 via-[#3d3217]/55 to-[#3d3217]/20" />

            {/* Bottom gradient */}
            <div className="absolute inset-x-0 bottom-0 -z-10 h-64 bg-gradient-to-t from-[#3d3217]/65 to-transparent" />

            {/* Glass decorative circles */}
            <div className="pointer-events-none absolute -top-32 -right-32 -z-10 h-[500px] w-[500px] rounded-full border border-white/15 bg-white/[0.025] backdrop-blur-[2px] md:h-[650px] md:w-[650px]" />

            <div className="relative container mx-auto flex min-h-[640px] max-w-7xl flex-col justify-center px-5 pt-16 pb-12 md:min-h-[700px] md:px-8 md:pb-16 lg:px-10">
                {/* Eyebrow */}
                <div className="mb-8 flex flex-wrap items-center gap-3">
                    <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 shadow-lg backdrop-blur-xl">
                        <Sparkles size={13} className="text-[#ffcd18]" />

                        <span className="text-[10px] font-bold tracking-[0.16em] text-white uppercase">
                            A better way to travel
                        </span>
                    </div>

                    <span className="h-1 w-1 rounded-full bg-[#ffdf57]" />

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
                        <span className="relative inline-block text-[#ffcd18]">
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
                                    stroke="#ffdf57"
                                    strokeWidth="3"
                                    strokeLinecap="round"
                                />
                            </svg>
                        </span>
                    </h1>

                    <p className="mt-7 max-w-xl text-sm leading-7 text-white/80 sm:text-base md:text-[17px] md:leading-8">
                        Thoughtful car and van trips between the places you want to be. Find your
                        route, choose your seat, and enjoy getting there.
                    </p>
                </div>

                {/* Glass Search Panel */}

                <div id="search" className="relative z-20 mt-10 w-full max-w-6xl scroll-mt-28">
                    <div className="rounded-[24px] border border-white/40 bg-[#fffef5]/90 p-3 shadow-[0_20px_70px_rgba(0,0,0,0.22)] backdrop-blur-2xl md:rounded-[28px] md:p-4">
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
                                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#ffcd18]/20 text-[#ffdf57]">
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
