"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CheckCircle2, Clock3 } from "lucide-react";
import api from "@/lib/api";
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
        <div className="container" style={{ padding: "80px 0", maxWidth: 700 }}>
            <section className="surface" style={{ padding: 34, textAlign: "center" }}>
                {paid ? (
                    <CheckCircle2 size={42} color="#126b58" style={{ margin: "0 auto" }} />
                ) : (
                    <Clock3 size={42} color="#d28a3c" style={{ margin: "0 auto" }} />
                )}
                <div className="eyebrow" style={{ marginTop: 14 }}>
                    {paid ? "Payment received" : refundPending ? "Refund in progress" : "Confirming your payment"}
                </div>
                <h1 style={{ fontSize: 31, letterSpacing: "-.05em", margin: "9px 0" }}>
                            {paid ? "You’re all set." : refundPending ? "Your seat hold expired." : "One moment, please."}
                </h1>
                {error ? (
                    <p style={{ color: "#a84839" }}>{error}</p>
                ) : (
                    data && (
                        <p style={{ color: "#607673", lineHeight: 1.7 }}>
                            Booking reference <b>{data.bookingCode}</b>.{" "}
                            {paid
                                ? "Your trip is confirmed."
                                : refundPending
                                  ? "The payment arrived after your five-minute seat hold expired, so a refund was initiated."
                                  : data.bookingStatus === "CONFIRMED"
                                    ? "Your booking is confirmed."
                                    : "Stripe received your payment. We’re waiting for the secure webhook to confirm your booking."}
                        </p>
                    )
                )}
                <div style={{ display: "flex", justifyContent: "center", gap: 10, marginTop: 22 }}>
                    <button className="btn-secondary" onClick={() => location.reload()}>
                        Refresh status
                    </button>
                    <Link href="/account" className="btn-primary">
                        Go to my trips
                    </Link>
                </div>
            </section>
        </div>
    );
}
