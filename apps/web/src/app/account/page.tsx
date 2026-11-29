"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
    Armchair,
    ArrowRight,
    CalendarClock,
    LogOut,
    MapPin,
    Save,
    UserRound,
    X,
} from "lucide-react";
import api from "@/lib/api";
import { AUTH_CHANGED_EVENT, notifyAuthChanged } from "@/lib/auth-events";
import { formatCad } from "@/lib/currency";

type User = { id: string; name: string; email: string; phone?: string | null };
type Booking = {
    id: string;
    bookingCode: string;
    status: string;
    totalAmount: string | number;
    currency: string;
    boardingStopName: string;
    droppingStopName: string;
    boardingLocation?: string | null;
    droppingLocation?: string | null;
    trip: {
        startsAt: string;
        timeZone: string;
        route?: { name: string } | null;
        vehicle: { name: string };
    };
    seats: { seatNumber: string }[];
    cancellation?: { status: string } | null;
};

const statusTone: Record<string, string> = {
    CONFIRMED: "border-emerald-400/20 bg-emerald-400/10 text-emerald-300",
    PENDING_PAYMENT: "border-amber-400/20 bg-amber-400/10 text-amber-200",
    CANCELLED: "border-red-400/20 bg-red-400/10 text-red-300",
    EXPIRED: "border-border bg-background text-muted",
    REFUNDED: "border-border bg-background text-muted",
};

export default function AccountPage() {
    const [user, setUser] = useState<User | null>(null);
    const [loadingAccount, setLoadingAccount] = useState(true);
    const [bookings, setBookings] = useState<Booking[]>([]);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [editing, setEditing] = useState(false);
    const [name, setName] = useState("");
    const [phone, setPhone] = useState("");
    const [saving, setSaving] = useState(false);
    const [cancelBooking, setCancelBooking] = useState<Booking | null>(null);
    const [cancelReason, setCancelReason] = useState("");
    const [cancelSubmitting, setCancelSubmitting] = useState(false);
    useEffect(() => {
        if (!cancelBooking) return;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape" && !cancelSubmitting) setCancelBooking(null);
        };
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        window.addEventListener("keydown", onKeyDown);
        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener("keydown", onKeyDown);
        };
    }, [cancelBooking, cancelSubmitting]);
    const loadAccount = useCallback(async () => {
        setLoadingAccount(true);
        setError("");
        try {
            const response = await api.get("/auth/me");
            const profile = response.data.data.user as User;
            setUser(profile);
            setName(profile.name);
            setPhone(profile.phone ?? "");
            try {
                const bookingsResponse = await api.get("/users/me/bookings");
                setBookings(bookingsResponse.data.data ?? []);
            } catch {
                // A booking-list failure should not make a valid signed-in user look logged out.
                setBookings([]);
            }
        } catch {
            setUser(null);
            setBookings([]);
            setError("Sign in to view your account.");
        } finally {
            setLoadingAccount(false);
        }
    }, []);
    useEffect(() => {
        void loadAccount();
        const authChanged = () => {
            if (localStorage.getItem("carboo.accessToken")) {
                void loadAccount();
            } else {
                setUser(null);
                setBookings([]);
                setError("Sign in to view your account.");
                setLoadingAccount(false);
            }
        };
        const onFocus = () => {
            if (localStorage.getItem("carboo.accessToken")) void loadAccount();
        };
        window.addEventListener(AUTH_CHANGED_EVENT, authChanged);
        window.addEventListener("focus", onFocus);
        return () => {
            window.removeEventListener(AUTH_CHANGED_EVENT, authChanged);
            window.removeEventListener("focus", onFocus);
        };
    }, [loadAccount]);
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
    async function cancelBookingNow(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (!cancelBooking) return;
        setCancelSubmitting(true);
        try {
            const response = await api.post(`/users/me/bookings/${cancelBooking.id}/cancellation`, {
                reason: cancelReason.trim() || undefined,
            });
            const cancellation = response.data?.data;
            setNotice("Booking cancelled. Its seats are available for other travellers. No refund will be issued.");
            setBookings((current) =>
                current.map((b) =>
                    b.id === cancelBooking.id
                        ? { ...b, status: "CANCELLED", cancellation: { status: cancellation?.status ?? "APPROVED" } }
                        : b,
                ),
            );
            setCancelBooking(null);
            setCancelReason("");
        } catch (e: any) {
            setNotice(e?.response?.data?.error?.message ?? "Could not cancel this booking.");
        } finally {
            setCancelSubmitting(false);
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
            notifyAuthChanged();
            location.href = "/";
        }
    }
    if (error && !loadingAccount)
        return (
            <main className="mx-auto flex min-h-[55vh] w-full max-w-7xl items-center justify-center px-4 pt-24 pb-16 sm:px-6">
                <section className="border-border bg-surface w-full max-w-lg rounded-3xl border p-8 text-center sm:p-10">
                    <span className="bg-primary text-background mx-auto flex size-14 items-center justify-center rounded-2xl">
                        <UserRound size={25} />
                    </span>
                    <h1 className="text-foreground mt-5 text-2xl font-semibold tracking-tight">
                        Your account is waiting
                    </h1>
                    <p className="text-muted mt-2 text-sm">{error}</p>
                    <Link
                        href="/login"
                        className="bg-primary text-background hover:bg-primary-hover mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold transition"
                    >
                        Sign in <ArrowRight size={15} />
                    </Link>
                </section>
            </main>
        );
    if (loadingAccount || !user)
        return (
            <main className="mx-auto min-h-[55vh] w-full max-w-7xl px-4 pt-32 pb-16 sm:px-6">
                <div className="border-border bg-surface text-muted mx-auto max-w-5xl animate-pulse rounded-3xl border p-8 text-sm">
                    Loading your account…
                </div>
            </main>
        );
    return (
        <main className="mx-auto w-full max-w-7xl px-4 pt-28 pb-16 sm:px-6 sm:pt-6 lg:px-10">
            <header className="border-border mb-8 flex flex-col justify-between gap-5 border-b pb-7 sm:flex-row sm:items-end">
                <div>
                    <div className="mb-3 flex items-center gap-2">
                        <span className="bg-primary h-[2px] w-6" />
                        <span className="text-muted text-[10px] font-bold tracking-[0.18em] uppercase">
                            Your Carboo
                        </span>
                    </div>
                    <h1 className="text-foreground text-4xl font-semibold tracking-[-0.06em] sm:text-5xl">
                        Hi, {user.name.split(" ")[0]}.
                    </h1>
                    <p className="text-muted mt-3 text-sm">
                        Your profile and trips, all in one place.
                    </p>
                </div>
                <div className="flex gap-3">
                    <Link
                        href="/trips"
                        className="bg-primary text-background hover:bg-primary-hover inline-flex h-11 items-center gap-2 rounded-xl px-4 text-xs font-bold transition"
                    >
                        Find a ride <ArrowRight size={15} />
                    </Link>
                    <button
                        onClick={logout}
                        className="border-border bg-surface text-foreground hover:border-primary/50 hover:text-primary inline-flex h-11 items-center gap-2 rounded-xl border px-4 text-xs font-semibold transition"
                    >
                        <LogOut size={15} /> Sign out
                    </button>
                </div>
            </header>

            {notice && (
                <p
                    role="status"
                    className="border-primary/20 bg-primary/10 text-primary mb-5 rounded-xl border px-4 py-3 text-sm"
                >
                    {notice}
                </p>
            )}

            <div className="grid items-start gap-5 lg:grid-cols-[minmax(270px,0.72fr)_minmax(0,1.6fr)]">
                <div className="space-y-5">
                    <section className="border-border bg-surface rounded-2xl border p-5 sm:p-6">
                        <div className="mb-5 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <span className="bg-primary/10 text-primary flex size-10 items-center justify-center rounded-xl">
                                    <UserRound size={19} />
                                </span>
                                <h2 className="text-foreground text-base font-semibold">
                                    Your profile
                                </h2>
                            </div>
                            <button
                                onClick={() => setEditing(!editing)}
                                className="border-border text-muted hover:border-primary/50 hover:text-primary rounded-lg border px-3 py-2 text-xs font-semibold transition"
                            >
                                {editing ? "Cancel" : "Edit"}
                            </button>
                        </div>
                        {editing ? (
                            <form onSubmit={saveProfile} className="space-y-4">
                                <label className="block">
                                    <span className="text-foreground text-xs font-semibold">
                                        Name
                                    </span>
                                    <input
                                        required
                                        minLength={2}
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        className="border-border bg-background text-foreground focus:border-primary mt-2 h-11 w-full rounded-xl border px-3 text-sm outline-none"
                                    />
                                </label>
                                <label className="block">
                                    <span className="text-foreground text-xs font-semibold">
                                        Phone
                                    </span>
                                    <input
                                        value={phone}
                                        onChange={(e) => setPhone(e.target.value)}
                                        className="border-border bg-background text-foreground focus:border-primary mt-2 h-11 w-full rounded-xl border px-3 text-sm outline-none"
                                    />
                                </label>
                                <button
                                    disabled={saving}
                                    className="bg-primary text-background inline-flex h-10 items-center gap-2 rounded-xl px-4 text-xs font-bold disabled:opacity-60"
                                >
                                    <Save size={14} />
                                    {saving ? "Saving…" : "Save profile"}
                                </button>
                            </form>
                        ) : (
                            <dl className="space-y-4 text-sm">
                                <div>
                                    <dt className="text-muted text-[10px] font-bold tracking-wider uppercase">
                                        Name
                                    </dt>
                                    <dd className="text-foreground mt-1">{user.name}</dd>
                                </div>
                                <div>
                                    <dt className="text-muted text-[10px] font-bold tracking-wider uppercase">
                                        Email
                                    </dt>
                                    <dd className="text-foreground mt-1 break-all">{user.email}</dd>
                                </div>
                                <div>
                                    <dt className="text-muted text-[10px] font-bold tracking-wider uppercase">
                                        Phone
                                    </dt>
                                    <dd className="text-foreground mt-1">
                                        {user.phone ?? "No phone added"}
                                    </dd>
                                </div>
                            </dl>
                        )}
                    </section>
                    <section className="border-primary/20 relative overflow-hidden rounded-2xl border bg-[#211e15] p-5 sm:p-6">
                        <div className="bg-primary/10 pointer-events-none absolute -right-12 -bottom-16 size-40 rounded-full blur-2xl" />
                        <CalendarClock size={20} className="text-primary" />
                        <h2 className="mt-4 text-base font-semibold text-white">
                            Every trip, together
                        </h2>
                        <p className="mt-2 text-xs leading-6 text-white/55">
                            Your bookings appear here, with the route, seats, and payment details in
                            one place.
                        </p>
                        <Link
                            href="/trips"
                            className="text-primary hover:text-primary-hover mt-4 inline-flex items-center gap-2 text-xs font-bold"
                        >
                            Explore trips <ArrowRight size={14} />
                        </Link>
                    </section>
                </div>

                <section>
                    <div className="mb-4 flex items-end justify-between gap-3">
                        <div>
                            <h2 className="text-foreground text-xl font-semibold tracking-tight">
                                Booking history
                            </h2>
                            <p className="text-muted mt-1 text-xs">
                                {bookings.length} {bookings.length === 1 ? "booking" : "bookings"}
                            </p>
                        </div>
                    </div>
                    {bookings.length === 0 ? (
                        <div className="border-border bg-surface/50 rounded-2xl border border-dashed px-6 py-12 text-center">
                            <span className="bg-primary/10 text-primary mx-auto flex size-12 items-center justify-center rounded-2xl">
                                <MapPin size={20} />
                            </span>
                            <h3 className="text-foreground mt-4 text-base font-semibold">
                                No bookings yet
                            </h3>
                            <p className="text-muted mt-2 text-sm">
                                Your upcoming trips will show here.
                            </p>
                            <Link
                                href="/trips"
                                className="text-primary hover:text-primary-hover mt-5 inline-flex items-center gap-2 text-xs font-bold"
                            >
                                Find your first ride <ArrowRight size={14} />
                            </Link>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {bookings.map((b) => (
                                <article
                                    key={b.id}
                                    className="border-border bg-surface hover:border-primary/35 rounded-2xl border p-4 transition sm:p-5"
                                >
                                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                                        <div className="min-w-0">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h3 className="text-foreground text-sm font-bold">
                                                    {b.boardingStopName}
                                                    <span className="text-primary mx-2">→</span>
                                                    {b.droppingStopName}
                                                </h3>
                                                <span
                                                    className={`rounded-full border px-2.5 py-1 text-[9px] font-bold tracking-wide uppercase ${statusTone[b.status] ?? "border-border bg-background text-muted"}`}
                                                >
                                                    {b.status.replaceAll("_", " ")}
                                                </span>
                                            </div>
                                            <p className="text-muted mt-2 text-xs">
                                                {b.trip.route?.name ?? b.trip.vehicle.name} ·{" "}
                                                {new Intl.DateTimeFormat("en-US", {
                                                    dateStyle: "medium",
                                                    timeStyle: "short",
                                                    hour12: true,
                                                    timeZone: b.trip.timeZone,
                                                }).format(new Date(b.trip.startsAt))}
                                            </p>
                                            {(b.boardingLocation || b.droppingLocation) && (
                                                <p className="text-muted mt-1 text-[11px]">
                                                    {b.boardingLocation && `Pickup: ${b.boardingLocation}`}
                                                    {b.boardingLocation && b.droppingLocation ? " · " : ""}
                                                    {b.droppingLocation && `Drop-off: ${b.droppingLocation}`}
                                                </p>
                                            )}
                                            <div className="text-muted mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[10px]">
                                                <span className="inline-flex items-center gap-1.5">
                                                    <Armchair size={13} className="text-primary" />{" "}
                                                    Seats{" "}
                                                    {b.seats.map((s) => s.seatNumber).join(", ")}
                                                </span>
                                                <Link href={`/account/bookings/${encodeURIComponent(b.bookingCode)}`} className="font-semibold text-primary hover:underline">Manage {b.bookingCode}</Link>
                                                {b.cancellation && (
                                                    <span>
                                                        {b.cancellation.status === "APPROVED"
                                                            ? "Cancelled · no refund"
                                                            : `Cancellation ${b.cancellation.status.toLowerCase()}`}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                        <div className="border-border flex shrink-0 items-center justify-between gap-3 border-t pt-3 sm:flex-col sm:items-end sm:border-0 sm:pt-0">
                                            <b className="text-foreground text-base">
                                                {formatCad(b.totalAmount)}
                                            </b>
                                            {b.status === "CONFIRMED" && (!b.cancellation || b.cancellation.status === "REQUESTED") && (
                                                <button
                                                    className="text-muted decoration-border hover:text-primary text-[10px] font-semibold underline underline-offset-4 transition"
                                                    onClick={() => {
                                                        setCancelReason("");
                                                        setCancelBooking(b);
                                                    }}
                                                >
                                                    Cancel booking
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </article>
                            ))}
                        </div>
                    )}
                </section>
            </div>
            {cancelBooking && (
                <div
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 px-4 py-6 backdrop-blur-sm"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget && !cancelSubmitting)
                            setCancelBooking(null);
                    }}
                >
                    <section
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="cancellation-title"
                        className="border-border bg-surface w-full max-w-lg rounded-3xl border p-6 shadow-2xl sm:p-8"
                    >
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <p className="text-primary text-[10px] font-bold tracking-[0.18em] uppercase">
                                    Booking {cancelBooking.bookingCode}
                                </p>
                                <h2
                                    id="cancellation-title"
                                    className="text-foreground mt-2 text-2xl font-semibold tracking-tight"
                                >
                                    Cancel this booking now?
                                </h2>
                            </div>
                            <button
                                type="button"
                                disabled={cancelSubmitting}
                                onClick={() => setCancelBooking(null)}
                                className="border-border text-muted hover:border-primary/40 hover:text-foreground flex size-9 items-center justify-center rounded-xl border transition disabled:opacity-50"
                                aria-label="Close cancellation dialog"
                            >
                                <X size={17} />
                            </button>
                        </div>
                        <p className="text-muted mt-3 text-sm leading-6">
                            This cancels the booking immediately and releases its seats for other
                            travellers. No refund will be issued.
                        </p>
                        <div className="border-border bg-background/70 mt-5 rounded-2xl border p-4">
                            <p className="text-foreground text-xs font-semibold">
                                {cancelBooking.boardingStopName}{" "}
                                <span className="text-primary">→</span>{" "}
                                {cancelBooking.droppingStopName}
                            </p>
                            <p className="text-muted mt-1 text-[11px]">
                                {new Intl.DateTimeFormat("en-US", {
                                    dateStyle: "medium",
                                    timeStyle: "short",
                                    hour12: true,
                                    timeZone: cancelBooking.trip.timeZone,
                                }).format(new Date(cancelBooking.trip.startsAt))}{" "}
                                · Seats{" "}
                                {cancelBooking.seats.map((seat) => seat.seatNumber).join(", ")}
                            </p>
                        </div>
                        <form onSubmit={cancelBookingNow} className="mt-5 space-y-4">
                            <label className="block">
                                <span className="text-foreground text-xs font-semibold">
                                    Reason{" "}
                                    <span className="text-muted font-normal">(optional)</span>
                                </span>
                                <textarea
                                    autoFocus
                                    value={cancelReason}
                                    onChange={(event) => setCancelReason(event.target.value)}
                                    maxLength={500}
                                    rows={3}
                                    placeholder="Tell us why you need to cancel"
                                    className="border-border bg-background text-foreground placeholder:text-muted/60 focus:border-primary focus:ring-primary/15 mt-2 w-full resize-none rounded-xl border px-4 py-3 text-sm transition outline-none focus:ring-2"
                                />
                            </label>
                            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                                <button
                                    type="button"
                                    disabled={cancelSubmitting}
                                    onClick={() => setCancelBooking(null)}
                                    className="border-border text-foreground hover:border-primary/40 h-11 rounded-xl border px-4 text-sm font-semibold transition disabled:opacity-50"
                                >
                                    Keep booking
                                </button>
                                <button
                                    type="submit"
                                    disabled={cancelSubmitting}
                                    className="bg-primary text-background hover:bg-primary-hover inline-flex h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold transition disabled:cursor-wait disabled:opacity-60"
                                >
                                    {cancelSubmitting
                                        ? "Cancelling…"
                                        : "Cancel booking"}
                                </button>
                            </div>
                        </form>
                    </section>
                </div>
            )}
        </main>
    );
}
