"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import api from "@/lib/api";
import { AUTH_CHANGED_EVENT } from "@/lib/auth-events";

const navigation = [
    { label: "Home", href: "/" },
    { label: "Find a trip", href: "/trips" },
    { label: "Contact", href: "/contact" },
    // { label: "About", href: "/#about" },
    // { label: "Contact", href: "/#contact" },
];

export default function SiteHeader() {
    const pathname = usePathname();

    const [scrolled, setScrolled] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [accountName, setAccountName] = useState<string | null>(null);

    const isHomePage = pathname === "/";
    const transparent = isHomePage && !scrolled && !mobileMenuOpen;

    useEffect(() => {
        const handleScroll = () => {
            setScrolled(window.scrollY > 40);
        };

        handleScroll();

        window.addEventListener("scroll", handleScroll, {
            passive: true,
        });

        return () => {
            window.removeEventListener("scroll", handleScroll);
        };
    }, []);

    useEffect(() => {
        setMobileMenuOpen(false);
    }, [pathname]);

    useEffect(() => {
        let active = true;
        const syncAccount = async () => {
            if (!window.localStorage.getItem("carboo.accessToken")) {
                if (active) setAccountName(null);
                return;
            }
            try {
                const response = await api.get("/auth/me");
                if (active) setAccountName(response.data.data.user?.name ?? "My account");
            } catch {
                if (active) setAccountName(null);
            }
        };
        const handleAuthChange = () => void syncAccount();
        void syncAccount();
        window.addEventListener(AUTH_CHANGED_EVENT, handleAuthChange);
        window.addEventListener("storage", handleAuthChange);
        return () => {
            active = false;
            window.removeEventListener(AUTH_CHANGED_EVENT, handleAuthChange);
            window.removeEventListener("storage", handleAuthChange);
        };
    }, []);

    useEffect(() => {
        document.body.style.overflow = mobileMenuOpen ? "hidden" : "";

        return () => {
            document.body.style.overflow = "";
        };
    }, [mobileMenuOpen]);

    const logoColor = transparent ? "text-white" : "text-primary";

    const navColor = transparent
        ? "text-white/85 hover:text-primary"
        : "text-foreground/70 hover:text-primary";

    const actionTextColor = transparent
        ? "text-white hover:text-primary"
        : "text-foreground hover:text-primary";

    return (
        <>
            <header
                className={`fixed inset-x-0 top-0 z-50 w-full border-b transition-all duration-300 ${
                    transparent
                        ? "border-transparent bg-transparent"
                        : "border-border bg-background/95 shadow-[0_4px_25px_rgba(0,0,0,0.25)] backdrop-blur-2xl"
                }`}
            >
                <div className="container mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-5 px-5 md:h-[78px] md:px-8 lg:px-10">
                    {/* Logo */}
                    <Link
                        href="/"
                        aria-label="M Fly home"
                        className={`relative z-50 inline-flex shrink-0 items-center gap-1 text-[27px] font-bold tracking-[-0.075em] transition-colors duration-300 md:text-[30px] ${logoColor}`}
                    >
                        <Image src="/logo.png" alt="" width={42} height={42} priority className="h-9 w-9 object-contain md:h-10 md:w-10" />
                        M Fly<span className="text-primary">.</span>
                    </Link>

                    {/* Desktop navigation */}
                    <nav className="hidden items-center gap-8 lg:flex xl:gap-10">
                        {navigation.map((item) => (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={`text-[13px] font-semibold whitespace-nowrap transition-colors duration-300 ${navColor}`}
                            >
                                {item.label}
                            </Link>
                        ))}
                    </nav>

                    {/* Desktop actions */}
                    <div className="hidden shrink-0 items-center gap-5 md:flex">
                        <Link
                            href={accountName ? "/account" : "/login"}
                            className={`text-[13px] font-semibold whitespace-nowrap transition-colors duration-300 ${actionTextColor}`}
                        >
                            {accountName ? "My account" : "Log in"}
                        </Link>

                        <Link
                            href="/trips"
                            className="brand-yellow-cta group bg-primary hover:bg-primary-hover inline-flex h-[46px] items-center justify-center gap-3 rounded-full px-6 text-[13px] font-bold text-black shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_8px_25px_rgba(255,205,24,0.18)]"
                        >
                            Find a ride
                            <span className="bg-background/10 flex h-7 w-7 items-center justify-center rounded-full transition-transform duration-300 group-hover:rotate-45">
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
                                : "text-primary hover:bg-primary/10"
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
                    className={`border-border bg-background absolute inset-x-0 top-full overflow-hidden border-b shadow-[0_20px_35px_rgba(0,0,0,0.35)] transition-all duration-300 md:hidden ${
                        mobileMenuOpen
                            ? "visible max-h-[calc(100dvh-72px)] opacity-100"
                            : "invisible max-h-0 opacity-0"
                    }`}
                >
                    <div className="flex max-h-[calc(100dvh-72px)] flex-col overflow-y-auto px-6 pt-4 pb-8">
                        {/* Mobile links */}
                        <nav className="flex flex-col">
                            {navigation.map((item) => (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="group border-border text-foreground hover:text-primary flex items-center justify-between border-b py-[18px] text-[15px] font-semibold transition-colors"
                                >
                                    {item.label}

                                    <ArrowUpRight
                                        size={17}
                                        className="text-primary transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                                    />
                                </Link>
                            ))}
                        </nav>

                        {/* Mobile actions */}
                        <div className="mt-7 flex flex-col gap-3">
                            <Link
                                href={accountName ? "/account" : "/login"}
                                onClick={() => setMobileMenuOpen(false)}
                                className="border-border text-foreground hover:border-primary hover:text-primary flex h-[48px] items-center justify-center rounded-full border text-[13px] font-semibold transition-colors"
                            >
                                {accountName ? "My account" : "Log in"}
                            </Link>

                            <Link
                                href="/trips"
                                onClick={() => setMobileMenuOpen(false)}
                                className="brand-yellow-cta bg-primary hover:bg-primary-hover flex h-[50px] items-center justify-center gap-3 rounded-full text-[13px] font-bold text-[#111111] transition-colors"
                            >
                                Find a ride
                                <ArrowUpRight size={16} />
                            </Link>
                        </div>

                        <div className="mt-7 flex items-center gap-2">
                            <span className="bg-primary h-1.5 w-1.5 rounded-full" />
                            <span className="text-muted text-[10px] font-semibold tracking-[0.15em] uppercase">
                                Good journeys begin with M Fly.
                            </span>
                        </div>
                    </div>
                </div>
            </header>

            {/* Inner page header spacing */}
            {!isHomePage && <div aria-hidden="true" className="h-[72px] md:h-[78px]" />}
        </>
    );
}
