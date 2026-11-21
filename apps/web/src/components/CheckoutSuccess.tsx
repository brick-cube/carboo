"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CheckCircle2, Clock3 } from "lucide-react";
import api from "@/lib/api";
export function CheckoutSuccess({ sessionId }: { sessionId: string }) {
    const [data, setData] = useState<any>(null);
    const [error, setError] = useState("");
    useEffect(() => {
        if (sessionId)
            api.get("/public/payments/status", { params: { session_id: sessionId } })
                .then((r) => setData(r.data.data))
                .catch((e) =>
                    setError(
                        e?.response?.data?.error?.message ?? "We couldn’t verify this payment yet.",
                    ),
                );
        else setError("Missing payment confirmation reference.");
    }, [sessionId]);
    const paid = data?.paymentStatus === "paid";
    return (
        <div className="container" style={{ padding: "80px 0", maxWidth: 700 }}>
            <section className="surface" style={{ padding: 34, textAlign: "center" }}>
                {paid ? (
                    <CheckCircle2 size={42} color="#126b58" style={{ margin: "0 auto" }} />
                ) : (
                    <Clock3 size={42} color="#d28a3c" style={{ margin: "0 auto" }} />
                )}
                <div className="eyebrow" style={{ marginTop: 14 }}>
                    {paid ? "Payment received" : "Confirming your payment"}
                </div>
                <h1 style={{ fontSize: 31, letterSpacing: "-.05em", margin: "9px 0" }}>
                    {paid ? "You’re all set." : "One moment, please."}
                </h1>
                {error ? (
                    <p style={{ color: "#a84839" }}>{error}</p>
                ) : (
                    data && (
                        <p style={{ color: "#607673", lineHeight: 1.7 }}>
                            Booking reference <b>{data.bookingCode}</b>.{" "}
                            {paid
                                ? "Your trip is confirmed."
                                : "Stripe is processing the payment confirmation. Refresh in a few seconds."}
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
