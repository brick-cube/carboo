"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, Clock3 } from "lucide-react";
import api from "@/lib/api";
import { formatCad } from "@/lib/currency";
export function CheckoutSuccess({ sessionId }: { sessionId: string }) {
    const [data, setData] = useState<any>(null);
    const [error, setError] = useState("");
    useEffect(() => {
        if (!sessionId) {
            setError("Missing payment confirmation reference.");
            return;
        }

        let active = true;
        let finished = false;
        const checkStatus = async () => {
            try {
                const response = await api.get("/public/payments/status", {
                    params: { session_id: sessionId },
                });
                if (!active) return;
                const result = response.data.data;
                setData(result);
                if (
                    ["CONFIRMED", "REFUNDED", "EXPIRED"].includes(result.bookingStatus) ||
                    ["REFUND_PENDING", "REFUNDED"].includes(result.paymentRecordStatus)
                ) {
                    finished = true;
                }
            } catch (e: any) {
                if (active) {
                    setError(
                        e?.response?.data?.error?.message ?? "We couldn’t verify this payment yet.",
                    );
                }
            }
        };

        void checkStatus();
        const interval = window.setInterval(() => {
            if (!finished) void checkStatus();
        }, 2000);
        const timeout = window.setTimeout(() => {
            finished = true;
            window.clearInterval(interval);
        }, 60_000);
        return () => {
            active = false;
            window.clearInterval(interval);
            window.clearTimeout(timeout);
        };
    }, [sessionId]);
    const paid = data?.paymentStatus === "paid" && data?.bookingStatus === "CONFIRMED";
    const refundPending = data?.paymentRecordStatus === "REFUND_PENDING";
    return (
        <main className="mx-auto flex min-h-[64vh] w-full max-w-7xl items-center justify-center px-4 pt-16 pb-16 sm:px-6 sm:pt-16 lg:px-10">
            <section className="border-border bg-surface relative isolate w-full max-w-2xl overflow-hidden rounded-[28px] border p-6 shadow-[0_28px_90px_rgba(0,0,0,0.4)] sm:p-10 lg:p-12">
                <div className="border-primary/15 pointer-events-none absolute -top-24 -right-24 -z-10 size-72 rounded-full border" />
                <div className="bg-primary/10 pointer-events-none absolute -right-12 -bottom-24 -z-10 size-64 rounded-full blur-3xl" />

                <div
                    className={`flex size-16 items-center justify-center rounded-2xl ${paid ? "bg-primary text-background" : refundPending ? "bg-red-400/10 text-red-300" : "bg-primary/10 text-primary"}`}
                >
                    {paid ? (
                        <CheckCircle2 size={30} />
                    ) : (
                        <Clock3 size={29} className={!refundPending ? "animate-pulse" : ""} />
                    )}
                </div>
                <div className="mt-7 flex items-center gap-2">
                    <span className="bg-primary h-[2px] w-6" />
                    <span className="text-muted text-[10px] font-bold tracking-[0.18em] uppercase">
                        {paid
                            ? "Payment received"
                            : refundPending
                              ? "Refund in progress"
                              : "Confirming your payment"}
                    </span>
                </div>
                <h1 className="text-foreground mt-3 text-4xl font-semibold tracking-[-0.065em] sm:text-5xl">
                    {paid
                        ? "You’re all set."
                        : refundPending
                          ? "Your seat hold expired."
                          : "One moment, please."}
                </h1>
                <p className="text-muted mt-4 max-w-lg text-sm leading-7">
                    {error
                        ? error
                        : !data
                          ? "We’re checking your payment and booking details."
                          : paid
                            ? "Your trip is confirmed. We’ve saved your booking details to your account."
                            : refundPending
                              ? "The payment arrived after your five-minute seat hold expired, so a refund was initiated."
                              : "Stripe received your payment. We’re waiting for the secure confirmation to finish."}
                </p>

                {data && (
                    <div className="border-border bg-background/70 mt-7 grid gap-3 rounded-2xl border p-4 sm:grid-cols-2 sm:p-5">
                        <div>
                            <p className="text-muted text-[9px] font-bold tracking-[0.15em] uppercase">
                                Booking reference
                            </p>
                            <p className="text-foreground mt-1.5 font-mono text-sm font-semibold tracking-wide">
                                {data.bookingCode}
                            </p>
                        </div>
                        {data.amount != null && (
                            <div className="sm:text-right">
                                <p className="text-muted text-[9px] font-bold tracking-[0.15em] uppercase">
                                    Total paid
                                </p>
                                <p className="text-foreground mt-1.5 text-sm font-semibold">
                                    {formatCad(data.amount)}
                                </p>
                            </div>
                        )}
                    </div>
                )}

                {!paid && !refundPending && !error && (
                    <p className="text-muted mt-4 inline-flex items-center gap-2 text-[11px]">
                        <span className="bg-primary size-1.5 animate-pulse rounded-full" />
                        Payment status updates automatically.
                    </p>
                )}

                <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                    {paid ? (
                        <Link
                            href="/account"
                            className="group bg-primary text-background hover:bg-primary-hover inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold transition"
                        >
                            View my trips{" "}
                            <ArrowRight
                                size={16}
                                className="transition-transform group-hover:translate-x-1"
                            />
                        </Link>
                    ) : (
                        <button
                            onClick={() => location.reload()}
                            className="bg-primary text-background hover:bg-primary-hover inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold transition"
                        >
                            Refresh status <ArrowRight size={16} />
                        </button>
                    )}
                    <Link
                        href="/trips"
                        className="border-border text-foreground hover:border-primary/50 hover:text-primary inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl border px-5 py-3 text-sm font-semibold transition"
                    >
                        <ArrowLeft size={15} /> Back to trips
                    </Link>
                </div>
            </section>
        </main>
    );
}
