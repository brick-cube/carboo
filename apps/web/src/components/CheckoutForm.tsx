"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, LockKeyhole, ShieldCheck } from "lucide-react";
import api from "@/lib/api";
type Hold = {
    bookingId: string;
    bookingCode: string;
    expiresAt: string;
    subtotal: string | number;
    currency: string;
};
export function CheckoutForm({ params }: { params: Record<string, string | undefined> }) {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [phone, setPhone] = useState("");
    const [error, setError] = useState("");
    const [hold, setHold] = useState<Hold | null>(null);
    const [busy, setBusy] = useState(false);
    const seats = (params.seats ?? "").split(",").filter(Boolean);
    async function submit(e: React.FormEvent) {
        e.preventDefault();
        setError("");
        setBusy(true);
        try {
            let tripId = params.tripId;
            if (!tripId && params.templateId) {
                const created = await api.post("/public/trips/materialize", {
                    templateId: params.templateId,
                    date: params.date,
                });
                tripId = created.data.data.id;
            }
            if (!tripId) throw new Error("Choose a trip before checkout.");
            const result = await api.post("/public/bookings/hold", {
                tripId,
                seatIds: seats,
                fromStopIndex: Number(params.from),
                toStopIndex: Number(params.to),
                customerName: name,
                customerEmail: email,
                customerPhone: phone || undefined,
            });
            setHold(result.data.data);
        } catch (e: any) {
            setError(
                e?.response?.data?.error?.message ??
                    e?.message ??
                    "We couldn’t hold these seats. Please try again.",
            );
        } finally {
            setBusy(false);
        }
    }
    async function pay() {
        if (!hold) return;
        setBusy(true);
        setError("");
        try {
            const result = await api.post(`/public/bookings/${hold.bookingId}/checkout`);
            window.location.assign(result.data.data.checkoutUrl);
        } catch (e: any) {
            setError(
                e?.response?.data?.error?.message ??
                    "Online payment could not start. Your hold may have expired.",
            );
        } finally {
            setBusy(false);
        }
    }
    if (hold)
        return (
            <div className="container" style={{ padding: "75px 0", maxWidth: 700 }}>
                <section className="surface" style={{ padding: 32, textAlign: "center" }}>
                    <span className="eyebrow">Seats held for 10 minutes</span>
                    <h1 style={{ fontSize: 32, letterSpacing: "-.04em" }}>
                        Your checkout is ready
                    </h1>
                    <p style={{ color: "#607673", lineHeight: 1.7 }}>
                        Booking reference <b>{hold.bookingCode}</b>. Your seats are held until{" "}
                        {new Intl.DateTimeFormat("en-CA", {
                            hour: "numeric",
                            minute: "2-digit",
                            timeZone: "America/Toronto",
                        }).format(new Date(hold.expiresAt))}{" "}
                        Eastern time.
                    </p>
                    <p style={{ fontSize: 13, color: "#607673" }}>
                        Complete payment before the seat hold expires. Stripe may remain open
                        longer, but payments after the hold expires are refunded.
                    </p>
                    <div style={{ fontSize: 20, fontWeight: 850, margin: "20px 0" }}>
                        {new Intl.NumberFormat("en-CA", {
                            style: "currency",
                            currency: hold.currency,
                        }).format(Number(hold.subtotal))}
                    </div>
                    {error && (
                        <p role="alert" style={{ color: "#a84839", fontSize: 13 }}>
                            {error}
                        </p>
                    )}
                    <button
                        disabled={busy}
                        onClick={pay}
                        className="btn-primary"
                        style={{ width: "100%" }}
                    >
                        {busy ? "Opening secure checkout…" : "Continue to secure payment"}
                        <LockKeyhole size={16} />
                    </button>
                    <Link
                        href="/trips"
                        className="btn-secondary"
                        style={{ width: "100%", marginTop: 10 }}
                    >
                        Back to trips
                    </Link>
                </section>
            </div>
        );
    return (
        <div className="container" style={{ padding: "34px 0 60px", maxWidth: 980 }}>
            <Link
                href="/trips"
                style={{
                    fontSize: 13,
                    color: "#607673",
                    display: "inline-flex",
                    gap: 7,
                    alignItems: "center",
                }}
            >
                <ArrowLeft size={15} /> Back to trip
            </Link>
            <div
                style={{
                    display: "grid",
                    gridTemplateColumns: "1.2fr .8fr",
                    gap: 20,
                    marginTop: 18,
                }}
            >
                <form onSubmit={submit} className="surface" style={{ padding: 26 }}>
                    <div className="eyebrow">Almost there</div>
                    <h1 style={{ fontSize: 30, letterSpacing: "-.05em", margin: "8px 0 20px" }}>
                        Passenger details
                    </h1>
                    <label style={{ display: "block", marginBottom: 14 }}>
                        <span className="field-label">Full name</span>
                        <input
                            required
                            minLength={2}
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            autoComplete="name"
                            className="field"
                        />
                    </label>
                    <label style={{ display: "block", marginBottom: 14 }}>
                        <span className="field-label">Email for booking updates</span>
                        <input
                            required
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            autoComplete="email"
                            className="field"
                        />
                    </label>
                    <label style={{ display: "block", marginBottom: 18 }}>
                        <span className="field-label">Phone (optional)</span>
                        <input
                            type="tel"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            autoComplete="tel"
                            className="field"
                        />
                    </label>
                    {error && (
                        <div
                            role="alert"
                            style={{
                                background: "#fff1ee",
                                padding: 12,
                                borderRadius: 10,
                                color: "#a84839",
                                fontSize: 13,
                                marginBottom: 15,
                            }}
                        >
                            {error}
                        </div>
                    )}
                    <button
                        disabled={busy || !seats.length}
                        className="btn-primary"
                        style={{ width: "100%" }}
                    >
                        {busy ? "Reserving your seats…" : "Hold seats and continue"}
                        <LockKeyhole size={15} />
                    </button>
                    <p
                        style={{
                            fontSize: 11,
                            color: "#607673",
                            display: "flex",
                            gap: 7,
                            lineHeight: 1.5,
                        }}
                    >
                        <ShieldCheck size={15} style={{ flexShrink: 0, color: "#126b58" }} />
                        You’ll have 10 minutes to complete checkout after the hold is created.
                    </p>
                </form>
                <aside className="surface" style={{ padding: 24, height: "fit-content" }}>
                    <div className="eyebrow">Booking summary</div>
                    <h2 style={{ fontSize: 19, margin: "9px 0 16px" }}>{params.date}</h2>
                    <p style={{ color: "#607673", fontSize: 13 }}>
                        Selected seats: {seats.length || "None"}
                    </p>
                    <p style={{ color: "#607673", fontSize: 12, lineHeight: 1.6 }}>
                        We confirm seat availability and calculate the final fare when the temporary
                        hold is created.
                    </p>
                    <div
                        style={{
                            borderTop: "1px solid #e3e9e3",
                            paddingTop: 14,
                            marginTop: 17,
                            fontSize: 13,
                            display: "flex",
                            justifyContent: "space-between",
                        }}
                    >
                        <span>Seat hold</span>
                        <b>10 minutes</b>
                    </div>
                </aside>
            </div>
        </div>
    );
}
