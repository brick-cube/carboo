"use client";

import { useState } from "react";
import { ArrowUpRight, CheckCircle2, Mail, MapPin, MessageCircle, ShieldCheck } from "lucide-react";
import api from "@/lib/api";

const topics = ["Booking support", "Special booking", "Routes and service", "Website feedback", "Other"];

export function ContactForm() {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [topic, setTopic] = useState(topics[0]!);
    const [message, setMessage] = useState("");
    const [website, setWebsite] = useState("");
    const [sending, setSending] = useState(false);
    const [error, setError] = useState("");
    const [sent, setSent] = useState(false);

    async function submit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setSending(true);
        setError("");
        setSent(false);
        try {
            await api.post("/public/contact", { name, email, topic, message, website });
            setSent(true);
            setName("");
            setEmail("");
            setTopic(topics[0]!);
            setMessage("");
            setWebsite("");
        } catch (requestError: any) {
            setError(requestError?.response?.data?.error?.message ?? "We couldn’t send your message. Please try again.");
        } finally {
            setSending(false);
        }
    }

    const inputClass = "border-border bg-background text-foreground placeholder:text-muted/60 focus:border-primary focus:ring-primary/15 mt-2 h-12 w-full rounded-xl border px-4 text-sm outline-none transition focus:ring-2";

    return (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(340px,0.75fr)] lg:gap-8">
            <section className="border-border bg-surface rounded-3xl border p-5 sm:p-8 lg:p-9">
                <div className="flex items-start justify-between gap-4">
                    <div>
                        <p className="text-muted text-[10px] font-bold tracking-[.18em] uppercase">Send us a note</p>
                        <h2 className="text-foreground mt-2 text-2xl font-semibold tracking-tight">How can we help?</h2>
                    </div>
                    <span className="bg-primary/10 text-primary hidden size-12 items-center justify-center rounded-2xl sm:flex"><MessageCircle size={21} /></span>
                </div>

                {sent && <div role="status" className="border-emerald-400/20 bg-emerald-400/10 mt-6 flex items-start gap-3 rounded-2xl border p-4 text-sm text-emerald-200"><CheckCircle2 size={18} className="mt-0.5 shrink-0" /><p>Your message is on its way. We’ll reply to the email address you provided.</p></div>}
                {error && <p role="alert" className="mt-6 rounded-xl border border-red-400/20 bg-red-400/10 px-4 py-3 text-sm text-red-300">{error}</p>}

                <form onSubmit={submit} className="mt-6 space-y-5">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <label className="block"><span className="text-foreground text-xs font-semibold">Your name</span><input required minLength={2} maxLength={100} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Alex Morgan" className={inputClass} /></label>
                        <label className="block"><span className="text-foreground text-xs font-semibold">Email address</span><input required type="email" maxLength={255} autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="alex@example.com" className={inputClass} /></label>
                    </div>
                    <label className="block"><span className="text-foreground text-xs font-semibold">What’s this about?</span><select value={topic} onChange={(event) => setTopic(event.target.value)} className={inputClass}>{topics.map((item) => <option key={item}>{item}</option>)}</select></label>
                    <label className="block"><span className="text-foreground text-xs font-semibold">Your message</span><textarea required minLength={10} maxLength={5000} rows={6} value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Tell us a little about how we can help…" className="border-border bg-background text-foreground placeholder:text-muted/60 focus:border-primary focus:ring-primary/15 mt-2 w-full resize-y rounded-xl border px-4 py-3 text-sm leading-6 outline-none transition focus:ring-2" /></label>
                    <label aria-hidden="true" className="absolute -left-[10000px] h-px w-px overflow-hidden">Website<input tabIndex={-1} autoComplete="off" value={website} onChange={(event) => setWebsite(event.target.value)} /></label>

                    <div className="flex flex-col gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-muted flex items-center gap-2 text-[11px]"><ShieldCheck size={14} className="text-primary" /> Your details are only used to respond.</p>
                        <button type="submit" disabled={sending} className="group bg-primary hover:bg-primary-hover inline-flex h-12 items-center justify-center gap-3 rounded-xl px-5 text-sm font-bold text-[#111] transition disabled:cursor-wait disabled:opacity-60">
                            {sending ? "Sending message…" : "Send message"}<span className="flex size-7 items-center justify-center rounded-lg bg-black/10 transition-transform group-hover:translate-x-0.5"><ArrowUpRight size={16} /></span>
                        </button>
                    </div>
                </form>
            </section>

            <aside className="space-y-4">
                <section className="relative overflow-hidden rounded-3xl border border-primary/20 bg-[#211e15] p-6 sm:p-8">
                    <div className="pointer-events-none absolute -right-14 -top-16 size-48 rounded-full bg-primary/10 blur-3xl" />
                    <div className="relative">
                        <span className="flex size-12 items-center justify-center rounded-2xl bg-primary text-[#111]"><Mail size={21} /></span>
                        <p className="mt-7 text-[10px] font-bold tracking-[.18em] text-primary uppercase">M Fly support</p>
                        <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white">Good journeys start with good support.</h2>
                        <p className="mt-3 text-sm leading-7 text-white/60">Whether it’s a booking question or a thought about the service, send us a message and our team will get back to you.</p>
                    </div>
                </section>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
                    <section className="border-border bg-surface rounded-2xl border p-5"><span className="bg-primary/10 text-primary flex size-10 items-center justify-center rounded-xl"><Mail size={18} /></span><h3 className="text-foreground mt-4 text-sm font-semibold">A direct reply</h3><p className="text-muted mt-1 text-xs leading-5">We’ll respond to the email address you include in the form.</p></section>
                    <section className="border-border bg-surface rounded-2xl border p-5"><span className="bg-primary/10 text-primary flex size-10 items-center justify-center rounded-xl"><MapPin size={18} /></span><h3 className="text-foreground mt-4 text-sm font-semibold">Across Canada</h3><p className="text-muted mt-1 text-xs leading-5">Questions about a route or trip? Include the cities and travel date.</p></section>
                </div>
            </aside>
        </div>
    );
}
