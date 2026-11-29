"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { ArrowLeft, CalendarClock, MapPin, Ticket } from "lucide-react";
import api from "@/lib/api";
import { formatCad } from "@/lib/currency";

type Booking = { bookingCode: string; status: string; boardingStopName: string; droppingStopName: string; totalAmount: string | number; trip: { startsAt: string; timeZone: string; route?: { name: string } | null; vehicle?: { name: string } | null }; seats: { seatNumber: string }[]; cancellation?: { status: string; reason?: string | null } | null };
function unwrap(response: any) { return response?.data?.data ?? response?.data; }

export default function AccountBookingPage() {
    return <Suspense fallback={<main className="mx-auto max-w-3xl px-5 py-16"><div className="border-border bg-surface rounded-3xl border p-8 text-sm text-muted">Loading booking details…</div></main>}><AccountBookingContent /></Suspense>;
}

function AccountBookingContent() {
    const params = useParams<{ bookingCode: string }>();
    const code = decodeURIComponent(params.bookingCode ?? "").toUpperCase();
    const [booking, setBooking] = useState<Booking | null>(null);
    const [error, setError] = useState("");
    useEffect(() => { let active = true; api.get(`/users/me/bookings/${encodeURIComponent(code)}`).then((result) => { if (active) setBooking(unwrap(result)); }).catch(() => { if (active) setError("Sign in to manage this booking, or check that the reference belongs to your account."); }); return () => { active = false; }; }, [code]);
    return <main className="mx-auto min-h-[70vh] max-w-3xl px-5 py-12 sm:py-16"><Link href="/account" className="text-muted hover:text-primary inline-flex items-center gap-2 text-sm"><ArrowLeft size={16} /> All bookings</Link><section className="border-border bg-surface mt-6 rounded-3xl border p-6 sm:p-9"><p className="text-primary text-xs font-bold tracking-[.18em] uppercase">Account booking</p><h1 className="text-foreground mt-2 text-3xl font-bold">Manage your trip</h1>{booking ? <div className="border-border bg-background mt-7 rounded-2xl border p-5"><div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-muted text-[10px] font-bold tracking-widest uppercase">Booking reference</p><p className="text-foreground mt-1 font-mono text-lg font-bold">{booking.bookingCode}</p></div><span className="border-border bg-surface rounded-full border px-3 py-1.5 text-[10px] font-bold uppercase">{booking.status.replaceAll("_", " ")}</span></div><div className="mt-6 grid gap-5 sm:grid-cols-2"><div><p className="text-muted flex items-center gap-2 text-xs"><MapPin size={14} /> Journey</p><p className="text-foreground mt-2 font-semibold">{booking.boardingStopName} → {booking.droppingStopName}</p><p className="text-muted mt-1 text-xs">{booking.trip.route?.name ?? booking.trip.vehicle?.name}</p></div><div><p className="text-muted flex items-center gap-2 text-xs"><CalendarClock size={14} /> Departure</p><p className="text-foreground mt-2 font-semibold">{new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short", hour12: true, timeZone: booking.trip.timeZone }).format(new Date(booking.trip.startsAt))}</p></div></div><div className="border-border mt-5 flex flex-wrap justify-between gap-3 border-t pt-4 text-sm"><span className="text-muted inline-flex items-center gap-2"><Ticket size={14} /> Seats {booking.seats.map((seat) => seat.seatNumber).join(", ")}</span><b className="text-foreground">{formatCad(booking.totalAmount)}</b></div>{booking.cancellation ? <p className="mt-5 rounded-xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-200">Cancellation request {booking.cancellation.status.toLowerCase()}. No refund will be issued.</p> : booking.status === "CONFIRMED" && <p className="text-muted mt-5 text-xs">To request a cancellation, use the cancellation action on your <Link href="/account" className="text-primary underline">account bookings list</Link>. No refund will be issued.</p>}</div> : <><p className="text-muted mt-6">{error || "Loading booking details…"}</p>{error && <Link href="/login" className="bg-primary text-background mt-5 inline-flex rounded-xl px-4 py-3 text-sm font-bold">Sign in to your account</Link>}</>}</section></main>;
}
