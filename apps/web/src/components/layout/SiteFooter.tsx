import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";

export function SiteFooter() {
    return (
        <footer className="mt-20 bg-[#211e15] text-[#fffbea]">
            <div className="container mx-auto max-w-7xl px-5 pt-14 pb-7 md:px-8 md:pt-16 lg:px-10">
                <div className="flex flex-col justify-between gap-12 md:flex-row md:gap-16">
                    {/* Brand */}
                    <div className="max-w-sm">
                        <Link
                            href="/"
                            className="inline-flex items-center gap-1 text-[30px] font-bold tracking-[-0.075em] text-white"
                        >
                            <Image src="/logo.png" alt="" width={44} height={44} className="h-10 w-10 object-contain" />
                            M Fly<span className="text-[#ffcd18]">.</span>
                        </Link>

                        <p className="mt-4 max-w-[310px] text-[14px] leading-7 text-white/55">
                            A better way to get between the places that matter. Comfortable rides,
                            clear prices and no guesswork.
                        </p>

                        <Link
                            href="/trips"
                            className="group mt-7 inline-flex items-center gap-3 text-[13px] font-semibold text-[#ffcd18] transition-colors hover:text-[#ffdf57]"
                        >
                            Find your next ride
                            <span className="flex h-7 w-7 items-center justify-center rounded-full border border-[#ffcd18]/30 transition-all duration-300 group-hover:rotate-45 group-hover:bg-[#ffcd18] group-hover:text-[#211e15]">
                                <ArrowUpRight size={15} />
                            </span>
                        </Link>
                    </div>

                    {/* Navigation */}
                    <div className="grid grid-cols-2 gap-10 sm:gap-20">
                        <div>
                            <h3 className="mb-5 text-[11px] font-bold tracking-[0.16em] text-white/40 uppercase">
                                Explore
                            </h3>

                            <ul className="space-y-4 text-[13px] font-medium text-white/65">
                                <li>
                                    <Link
                                        href="/#routes"
                                        className="transition-colors hover:text-[#ffcd18]"
                                    >
                                        Popular routes
                                    </Link>
                                </li>
                                <li>
                                    <Link
                                        href="/trips"
                                        className="transition-colors hover:text-[#ffcd18]"
                                    >
                                        Find a trip
                                    </Link>
                                </li>
                                <li>
                                    <Link
                                        href="/contact"
                                        className="transition-colors hover:text-[#ffcd18]"
                                    >
                                        Contact us
                                    </Link>
                                </li>
                            </ul>
                        </div>

                        <div>
                            <h3 className="mb-5 text-[11px] font-bold tracking-[0.16em] text-white/40 uppercase">
                                Your account
                            </h3>

                            <ul className="space-y-4 text-[13px] font-medium text-white/65">
                                <li>
                                    <Link
                                        href="/login"
                                        className="transition-colors hover:text-[#ffcd18]"
                                    >
                                        Sign in
                                    </Link>
                                </li>
                                <li>
                                    <Link
                                        href="/register"
                                        className="transition-colors hover:text-[#ffcd18]"
                                    >
                                        Create account
                                    </Link>
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>

                {/* Bottom bar */}
                <div className="mt-14 flex flex-col gap-4 border-t border-white/10 pt-6 text-[11px] font-medium text-white/35 sm:flex-row sm:items-center sm:justify-between">
                    <span>© 2026 M Fly · Canada</span>

                    <span className="tracking-wide">Travel a little better.</span>
                </div>
            </div>
        </footer>
    );
}
