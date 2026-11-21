
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";

const navigation = [
    { label: "Home", href: "/" },
    { label: "Find a trip", href: "/trips" },
    { label: "About", href: "/#about" },
    { label: "Contact", href: "/#contact" },
];

export default function SiteHeader() {
    const pathname = usePathname();

    const [scrolled, setScrolled] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    const isHomePage = pathname === "/";
    const transparent = isHomePage && !scrolled && !mobileMenuOpen;

    useEffect(() => {
        const handleScroll = () => {
            setScrolled(window.scrollY > 40);
        };

        handleScroll();
        window.addEventListener("scroll", handleScroll, { passive: true });

        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    useEffect(() => {
        setMobileMenuOpen(false);
    }, [pathname]);

    useEffect(() => {
        document.body.style.overflow = mobileMenuOpen ? "hidden" : "";

        return () => {
            document.body.style.overflow = "";
        };
    }, [mobileMenuOpen]);

    const textColor = transparent
        ? "text-white [text-shadow:0_1px_8px_rgba(0,0,0,0.45)]"
        : "text-[#3d3217]";

    const navColor = transparent
        ? "text-[#fffbea] hover:text-[#ffdf57]"
        : "text-[#81734f] hover:text-[#3d3217]";

    return (
        <>
            <header
                className={`fixed inset-x-0 top-0 z-50 w-full border-b transition-all duration-300 ${
                    transparent
                        ? "border-transparent bg-transparent"
                        : "border-[#eee4c5]/80 bg-[#fffbea]/95 shadow-[0_4px_25px_rgba(61,50,23,0.06)] backdrop-blur-2xl"
                }`}
            >
                <div className="container mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-5 px-5 md:h-[78px] md:px-8 lg:px-10">

                    {/* Logo */}
                    <Link
                        href="/"
                        aria-label="Carboo home"
                        className={`relative z-50 inline-flex shrink-0 items-center text-[27px] font-bold tracking-[-0.075em] transition-colors duration-300 md:text-[30px] ${textColor}`}
                    >
                        Carboo<span className="text-[#ffcd18]">.</span>
                    </Link>

                    {/* Desktop navigation */}
                    <nav className="hidden items-center gap-8 lg:flex xl:gap-10">
                        {navigation.map((item) => (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={`relative whitespace-nowrap text-[13px] font-semibold transition-colors duration-300 ${navColor}`}
                            >
                                {item.label}
                            </Link>
                        ))}
                    </nav>

                    {/* Desktop actions */}
                    <div className="hidden shrink-0 items-center gap-5 md:flex">
                        <Link
                            href="/login"
                            className={`whitespace-nowrap text-[13px] font-semibold transition-colors duration-300 ${textColor} ${
                                transparent
                                    ? "hover:text-[#ffdf57]"
                                    : "hover:text-[#a27b00]"
                            }`}
                        >
                            Log in
                        </Link>

                        <Link
                            href="/trips"
                            className="group inline-flex h-[46px] items-center justify-center gap-3 rounded-full bg-[#ffcd18] px-6 text-[13px] font-bold text-[#3d3217] shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#ffdf57] hover:shadow-[0_6px_20px_rgba(197,139,40,0.18)]"
                        >
                            Find a ride

                            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#3d3217]/10 transition-transform duration-300 group-hover:rotate-45">
                                <ArrowUpRight size={15} />
                            </span>
                        </Link>
                    </div>

                    {/* Mobile toggle */}
                    <button
                        type="button"
                        onClick={() => setMobileMenuOpen((prev) => !prev)}
                        className={`relative z-50 flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-all duration-300 md:hidden ${
                            transparent
                                ? "text-white [filter:drop-shadow(0_1px_5px_rgba(0,0,0,0.6))] hover:bg-white/10"
                                : "text-[#3d3217] hover:bg-[#ffcd18]/20"
                        }`}
                        aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
                        aria-expanded={mobileMenuOpen}
                    >
                        {mobileMenuOpen ? (
                            <X size={23} strokeWidth={1.8} />
                        ) : (
                            <Menu size={23} strokeWidth={1.8} />
                        )}
                    </button>
                </div>

                {/* Mobile navigation */}
                <div
                    className={`absolute inset-x-0 top-full overflow-hidden border-b border-[#eee4c5] bg-[#fffbea] shadow-[0_20px_35px_rgba(61,50,23,0.08)] transition-all duration-300 md:hidden ${
                        mobileMenuOpen
                            ? "visible max-h-[calc(100dvh-72px)] opacity-100"
                            : "invisible max-h-0 opacity-0"
                    }`}
                >
                    <div className="flex max-h-[calc(100dvh-72px)] flex-col overflow-y-auto px-6 pb-8 pt-4">
                        <nav className="flex flex-col">
                            {navigation.map((item) => (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="group flex items-center justify-between border-b border-[#eee4c5] py-[18px] text-[15px] font-semibold text-[#3d3217] transition-colors hover:text-[#a27b00]"
                                >
                                    {item.label}

                                    <ArrowUpRight
                                        size={17}
                                        className="text-[#c58b28] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                                    />
                                </Link>
                            ))}
                        </nav>

                        <div className="mt-7 flex flex-col gap-3">
                            <Link
                                href="/login"
                                onClick={() => setMobileMenuOpen(false)}
                                className="flex h-[48px] items-center justify-center rounded-full border border-[#eee4c5] text-[13px] font-semibold text-[#3d3217] transition-colors hover:bg-[#ffdf57]/20"
                            >
                                Log in
                            </Link>

                            <Link
                                href="/trips"
                                onClick={() => setMobileMenuOpen(false)}
                                className="flex h-[50px] items-center justify-center gap-3 rounded-full bg-[#ffcd18] text-[13px] font-bold text-[#3d3217] transition-colors hover:bg-[#ffdf57]"
                            >
                                Find a ride
                                <ArrowUpRight size={16} />
                            </Link>
                        </div>

                        <div className="mt-7 flex items-center gap-2">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#ffcd18]" />
                            <span className="text-[10px] font-semibold uppercase tracking-[0.15em] text-[#a89565]">
                                Good journeys begin with Carboo.
                            </span>
                        </div>
                    </div>
                </div>
            </header>

            {!isHomePage && (
                <div
                    aria-hidden="true"
                    className="h-[72px] md:h-[78px]"
                />
            )}
        </>
    );
}
