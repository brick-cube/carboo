import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { ContactForm } from "./ContactForm";

export const metadata: Metadata = {
    title: "Contact Carboo",
    description: "Get in touch with Carboo about bookings, routes, or our service across Canada.",
};

export default function ContactPage() {
    return (
        <main className="bg-background min-h-screen">
            <div className="container mx-auto max-w-7xl px-5 pt-10 pb-16 md:px-8 md:pt-14 lg:px-10 lg:pb-20">
                <Link href="/" className="text-muted hover:text-primary inline-flex items-center gap-2 text-xs font-semibold transition-colors"><ArrowLeft size={14} /> Back to Carboo</Link>
                <header className="mx-auto mb-9 mt-9 max-w-3xl text-center md:mb-12 md:mt-12">
                    <div className="mb-4 flex items-center justify-center gap-2"><span className="bg-primary h-[2px] w-6" /><span className="text-muted text-[10px] font-bold tracking-[.2em] uppercase">We’re here to help</span><span className="bg-primary h-[2px] w-6" /></div>
                    <h1 className="text-foreground text-4xl font-semibold tracking-[-.06em] sm:text-5xl md:text-6xl">Let’s get you <span className="text-primary">moving.</span></h1>
                    <p className="text-muted mx-auto mt-4 max-w-xl text-sm leading-7 sm:text-base">Send a note to the Carboo team. We’re happy to help with your booking, your route, or anything else about the ride.</p>
                </header>
                <ContactForm />
            </div>
        </main>
    );
}
