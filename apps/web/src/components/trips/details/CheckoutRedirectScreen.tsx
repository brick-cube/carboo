"use client";

import { useEffect, useState } from "react";
import { AlertCircle, Check, Clock3, LockKeyhole } from "lucide-react";
import type { Hold } from "./trip-detail.types";

type Props = {
    hold: Hold;
    timeZone: string;
    busy: boolean;
    error: string;
    onRetry: () => void;
};

export default function CheckoutRedirectScreen({ hold, timeZone, busy, error, onRetry }: Props) {
    const [remaining, setRemaining] = useState(300);

    useEffect(() => {
        const expiresAt = new Date(hold.expiresAt).getTime();
        const tick = () => setRemaining(Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000)));
        tick();
        const timer = window.setInterval(tick, 1000);
        return () => window.clearInterval(timer);
    }, [hold.bookingId, hold.expiresAt]);

    const mins = Math.floor(remaining / 60)
        .toString()
        .padStart(2, "0");
    const secs = (remaining % 60).toString().padStart(2, "0");
    const expired = remaining === 0;
    const expiryTime = new Intl.DateTimeFormat("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
        timeZone,
    }).format(new Date(hold.expiresAt));

    return (
        <main className="mx-auto flex min-h-[65vh] w-full max-w-7xl items-center justify-center px-4 py-12 sm:px-6 lg:px-10">
            <section className="border-border bg-surface w-full max-w-xl rounded-[28px] border p-6 text-center shadow-[0_28px_90px_rgba(0,0,0,0.35)] sm:p-10">
                <div className="bg-primary/10 text-primary mx-auto flex size-14 items-center justify-center rounded-2xl">
                    {expired ? <AlertCircle size={25} /> : <LockKeyhole size={24} />}
                </div>
                <p className="text-primary mt-6 inline-flex items-center gap-2 text-[10px] font-bold tracking-[0.18em] uppercase">
                    <span className="bg-primary h-[2px] w-5" /> Secure checkout
                </p>
                <h1 className="text-foreground mt-3 text-3xl font-semibold tracking-[-0.06em] sm:text-4xl">
                    {expired ? "Your hold has expired" : "Your seats are held"}
                </h1>
                <p className="text-muted mx-auto mt-3 max-w-md text-sm leading-6">
                    {expired
                        ? "This five-minute seat reservation has expired. Return to the trip to choose seats again."
                        : "We’ve reserved your seats for five minutes and are opening secure Stripe checkout."}
                </p>

                <div className="border-border bg-background/70 mx-auto mt-7 flex max-w-sm items-center justify-between rounded-2xl border px-4 py-4 text-left">
                    <div>
                        <p className="text-muted text-[9px] font-bold tracking-[0.14em] uppercase">
                            Booking reference
                        </p>
                        <p className="text-foreground mt-1 font-mono text-sm font-semibold">
                            {hold.bookingCode}
                        </p>
                        <p className="text-muted mt-1 text-[10px]">Held until {expiryTime}</p>
                    </div>
                    <div className="text-right">
                        <p className="text-muted text-[9px] font-bold tracking-[0.14em] uppercase">
                            Time remaining
                        </p>
                        <p
                            className={`mt-1 inline-flex items-center gap-1.5 font-mono text-2xl font-bold tabular-nums ${remaining <= 60 ? "text-red-400" : "text-primary"}`}
                        >
                            <Clock3 size={16} /> {mins}:{secs}
                        </p>
                    </div>
                </div>

                {error ? (
                    <div className="mx-auto mt-5 max-w-sm">
                        <p
                            role="alert"
                            className="rounded-xl border border-red-400/20 bg-red-400/10 px-4 py-3 text-sm text-red-300"
                        >
                            {error}
                        </p>
                        {!expired && (
                            <button
                                type="button"
                                disabled={busy}
                                onClick={onRetry}
                                className="bg-primary text-background hover:bg-primary-hover mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold transition disabled:opacity-50"
                            >
                                Retry secure checkout <LockKeyhole size={15} />
                            </button>
                        )}
                    </div>
                ) : expired ? (
                    <div className="text-muted mt-6 inline-flex items-center gap-2 text-sm font-medium">
                        <Check size={16} className="text-primary" /> Reservation window ended
                    </div>
                ) : (
                    <div className="border-primary/15 bg-primary/5 text-foreground mt-7 inline-flex items-center gap-3 rounded-full border px-5 py-3 text-sm font-medium">
                        <span className="border-primary/25 border-t-primary size-4 animate-spin rounded-full border-2" />
                        {busy ? "Opening secure checkout…" : "Preparing your checkout…"}
                    </div>
                )}
            </section>
        </main>
    );
}
