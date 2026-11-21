"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CalendarClock, LogOut, Save, UserRound } from "lucide-react";
import api from "@/lib/api";

type User = { id: string; name: string; email: string; phone?: string | null };
type Booking = {
    id: string;
    bookingCode: string;
    status: string;
    totalAmount: string | number;
    currency: string;
    boardingStopName: string;
    droppingStopName: string;
    trip: {
        startsAt: string;
        timeZone: string;
        route?: { name: string } | null;
        vehicle: { name: string };
    };
    seats: { seatNumber: string }[];
    cancellation?: { status: string } | null;
};

export default function AccountPage() {
    const [user, setUser] = useState<User | null>(null);
    const [bookings, setBookings] = useState<Booking[]>([]);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [editing, setEditing] = useState(false);
    const [name, setName] = useState("");
    const [phone, setPhone] = useState("");
    const [saving, setSaving] = useState(false);
    useEffect(() => {
        Promise.all([api.get("/auth/me"), api.get("/users/me/bookings")])
            .then(([u, b]) => {
                const profile = u.data.data.user as User;
                setUser(profile);
                setName(profile.name);
                setPhone(profile.phone ?? "");
                setBookings(b.data.data);
            })
            .catch(() => setError("Sign in to view your account."));
    }, []);
    async function saveProfile(e: React.FormEvent) {
        e.preventDefault();
        setSaving(true);
        setNotice("");
        try {
            const response = await api.patch("/users/me", { name, phone: phone || undefined });
            setUser(response.data.data.user);
            setEditing(false);
            setNotice("Profile updated.");
        } catch (e: any) {
            setNotice(e?.response?.data?.error?.message ?? "Could not update your profile.");
        } finally {
            setSaving(false);
        }
    }
    async function cancel(id: string) {
        const reason =
            window.prompt("Reason for your cancellation request (optional)") ?? undefined;
        try {
            await api.post(`/users/me/bookings/${id}/cancellation`, { reason });
            setNotice("Cancellation request sent.");
            setBookings((current) =>
                current.map((b) =>
                    b.id === id ? { ...b, cancellation: { status: "REQUESTED" } } : b,
                ),
            );
        } catch (e: any) {
            setNotice(e?.response?.data?.error?.message ?? "Could not request cancellation.");
        }
    }
    async function logout() {
        try {
            await api.post(
                "/auth/logout",
                {},
                { headers: { "X-CSRF-Token": localStorage.getItem("carboo.csrfToken") ?? "" } },
            );
        } finally {
            localStorage.removeItem("carboo.accessToken");
            localStorage.removeItem("carboo.csrfToken");
            location.href = "/";
        }
    }
    if (error)
        return (
            <div className="container" style={{ padding: "75px 0", textAlign: "center" }}>
                <h1>{error}</h1>
                <Link href="/login" className="btn-primary">
                    Sign in
                </Link>
            </div>
        );
    if (!user)
        return (
            <div className="container" style={{ padding: 70 }}>
                Loading your account…
            </div>
        );
    return (
        <div className="container" style={{ maxWidth: 960, padding: "52px 0 80px" }}>
            <div className="eyebrow">Your Carboo</div>
            <h1 style={{ fontSize: 34, letterSpacing: "-.05em", margin: "8px 0 24px" }}>
                Hi, {user.name.split(" ")[0]}.
            </h1>
            <div
                style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit,minmax(250px,1fr))",
                    gap: 16,
                }}
            >
                <section className="surface" style={{ padding: 22 }}>
                    <UserRound color="#126b58" />
                    <div
                        style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                        }}
                    >
                        <h2 style={{ fontSize: 18 }}>Your profile</h2>
                        <button
                            className="btn-secondary"
                            style={{ padding: "7px 10px", fontSize: 12 }}
                            onClick={() => setEditing(!editing)}
                        >
                            {editing ? "Cancel" : "Edit"}
                        </button>
                    </div>
                    {editing ? (
                        <form onSubmit={saveProfile}>
                            <label style={{ display: "block", marginBottom: 10 }}>
                                <span className="field-label">Name</span>
                                <input
                                    required
                                    minLength={2}
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    className="field"
                                />
                            </label>
                            <label style={{ display: "block", marginBottom: 12 }}>
                                <span className="field-label">Phone</span>
                                <input
                                    value={phone}
                                    onChange={(e) => setPhone(e.target.value)}
                                    className="field"
                                />
                            </label>
                            <button
                                disabled={saving}
                                className="btn-primary"
                                style={{ padding: "9px 12px", fontSize: 12 }}
                            >
                                <Save size={14} />
                                {saving ? "Saving…" : "Save profile"}
                            </button>
                        </form>
                    ) : (
                        <p style={{ fontSize: 14, color: "#607673" }}>
                            {user.name}
                            <br />
                            {user.email}
                            <br />
                            {user.phone ?? "No phone added"}
                        </p>
                    )}
                </section>
                <section className="surface" style={{ padding: 22 }}>
                    <CalendarClock color="#126b58" />
                    <h2 style={{ fontSize: 18 }}>Booking history</h2>
                    <p style={{ fontSize: 14, color: "#607673", lineHeight: 1.6 }}>
                        Your Carboo bookings appear below. Guest bookings stay linked to the email
                        used at checkout.
                    </p>
                    <Link href="/trips" style={{ color: "#126b58", fontWeight: 750, fontSize: 13 }}>
                        Find another ride →
                    </Link>
                </section>
            </div>
            {notice && (
                <p role="status" style={{ color: "#126b58", fontSize: 13, marginTop: 18 }}>
                    {notice}
                </p>
            )}
            <div style={{ marginTop: 28, display: "grid", gap: 12 }}>
                {bookings.length === 0 ? (
                    <div
                        className="surface"
                        style={{ padding: 26, color: "#607673", fontSize: 14 }}
                    >
                        No bookings yet. Your upcoming trips will show here.
                    </div>
                ) : (
                    bookings.map((b) => (
                        <section
                            key={b.id}
                            className="surface"
                            style={{
                                padding: 22,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                gap: 18,
                                flexWrap: "wrap",
                            }}
                        >
                            <div>
                                <b>
                                    {b.boardingStopName} → {b.droppingStopName}
                                </b>
                                <div style={{ marginTop: 6, fontSize: 12, color: "#607673" }}>
                                    {b.trip.route?.name ?? b.trip.vehicle.name} ·{" "}
                                    {new Intl.DateTimeFormat("en-CA", {
                                        dateStyle: "medium",
                                        timeStyle: "short",
                                        timeZone: b.trip.timeZone,
                                    }).format(new Date(b.trip.startsAt))}{" "}
                                    · Seats {b.seats.map((s) => s.seatNumber).join(", ")}
                                </div>
                                <div style={{ marginTop: 5, fontSize: 11, color: "#607673" }}>
                                    Ref {b.bookingCode} · {b.status.replaceAll("_", " ")}
                                    {b.cancellation
                                        ? ` · cancellation ${b.cancellation.status.toLowerCase()}`
                                        : ""}
                                </div>
                            </div>
                            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                                <b>
                                    {new Intl.NumberFormat("en-CA", {
                                        style: "currency",
                                        currency: b.currency,
                                    }).format(Number(b.totalAmount))}
                                </b>
                                {b.status === "CONFIRMED" && !b.cancellation && (
                                    <button
                                        className="btn-secondary"
                                        onClick={() => cancel(b.id)}
                                        style={{ padding: "9px 12px", fontSize: 12 }}
                                    >
                                        Request cancellation
                                    </button>
                                )}
                            </div>
                        </section>
                    ))
                )}
            </div>
            <button
                onClick={logout}
                className="btn-secondary"
                style={{ marginTop: 18, display: "inline-flex", gap: 8 }}
            >
                <LogOut size={15} /> Sign out
            </button>
        </div>
    );
}
