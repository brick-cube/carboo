"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
    ArrowRight,
    CarFront,
    Eye,
    EyeOff,
    LockKeyhole,
    Mail,
    Sparkles,
    UserRound,
} from "lucide-react";
import api from "@/lib/api";
import { notifyAuthChanged } from "@/lib/auth-events";
export function AccessForm({ mode }: { mode: "login" | "register" }) {
    const router = useRouter();
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    async function submit(e: React.FormEvent) {
        e.preventDefault();
        setBusy(true);
        setError("");
        try {
            const path = mode === "login" ? "/auth/login" : "/auth/register";
            const response = await api.post(
                path,
                mode === "login" ? { email, password } : { name, email, password },
            );
            localStorage.setItem("carboo.accessToken", response.data.data.accessToken);
            localStorage.setItem("carboo.csrfToken", response.data.data.csrfToken);
            notifyAuthChanged();
            router.push("/account");
            router.refresh();
        } catch (e: any) {
            setError(
                e?.response?.data?.error?.message ??
                    "We couldn’t sign you in. Please check your details.",
            );
        } finally {
            setBusy(false);
        }
    }
    const inputClass =
        "mt-2 h-12 w-full rounded-xl border border-border bg-background px-4 text-sm text-foreground outline-none transition placeholder:text-muted/60 focus:border-primary focus:ring-2 focus:ring-primary/15";

    return (
        <main className="mx-auto w-full max-w-7xl px-4 pt-16 pb-16 sm:px-6 sm:pt-8 lg:px-10">
            <div className="border-border bg-surface mx-auto grid max-w-5xl overflow-hidden rounded-[28px] border shadow-[0_28px_90px_rgba(0,0,0,0.4)] lg:grid-cols-[0.92fr_1.08fr]">
                <section className="relative isolate flex min-h-[280px] flex-col justify-between overflow-hidden bg-[#211e15] p-7 sm:p-10 lg:min-h-[600px] lg:p-12">
                    <div className="border-primary/20 pointer-events-none absolute -top-24 -right-20 -z-10 size-80 rounded-full border" />
                    <div className="bg-primary/10 pointer-events-none absolute -right-8 -bottom-28 -z-10 size-64 rounded-full blur-3xl" />
                    <Link
                        href="/"
                        className="inline-flex w-fit items-center text-2xl font-bold tracking-[-0.075em] text-white"
                    >
                        Carboo<span className="text-primary">.</span>
                    </Link>
                    <div className="mt-10 max-w-md lg:mt-0">
                        <span className="border-primary/25 bg-primary/10 text-primary inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[10px] font-bold tracking-[0.16em] uppercase">
                            <Sparkles size={13} /> Your next trip starts here
                        </span>
                        <h1 className="mt-6 text-4xl leading-[1.02] font-semibold tracking-[-0.065em] text-white sm:text-5xl">
                            {mode === "login"
                                ? "Good to have you back."
                                : "Make room for the journey."}
                        </h1>
                        <p className="mt-5 max-w-sm text-sm leading-7 text-white/60">
                            {mode === "login"
                                ? "Sign in to keep your plans close, manage bookings, and get back to the rides that move you."
                                : "Create your Carboo account for simpler bookings, saved details, and a smoother trip every time."}
                        </p>
                    </div>
                    <div className="mt-10 flex items-center gap-3 text-xs font-medium text-white/50 lg:mt-0">
                        <span className="bg-primary text-background flex size-9 items-center justify-center rounded-xl">
                            <CarFront size={19} />
                        </span>
                        Comfortable car and van trips across Canada
                    </div>
                </section>

                <section className="p-6 sm:p-10 lg:p-12">
                    <div className="mb-8">
                        <div className="mb-3 flex items-center gap-2">
                            <span className="bg-primary h-[2px] w-6" />
                            <span className="text-muted text-[10px] font-bold tracking-[0.18em] uppercase">
                                Carboo account
                            </span>
                        </div>
                        <h2 className="text-foreground text-3xl font-semibold tracking-[-0.06em]">
                            {mode === "login" ? "Welcome back" : "Create your account"}
                        </h2>
                        <p className="text-muted mt-2 text-sm leading-6">
                            {mode === "login"
                                ? "Sign in to view your trips and bookings."
                                : "A few details and you’re ready to ride."}
                        </p>
                    </div>

                    <form onSubmit={submit} className="space-y-5">
                        {mode === "register" && (
                            <label className="block">
                                <span className="text-foreground text-xs font-semibold">
                                    Full name
                                </span>
                                <span className="relative block">
                                    <UserRound
                                        size={16}
                                        className="text-muted absolute top-1/2 left-4 -translate-y-1/2"
                                    />
                                    <input
                                        required
                                        minLength={2}
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        autoComplete="name"
                                        placeholder="Your name"
                                        className={`${inputClass} pl-11`}
                                    />
                                </span>
                            </label>
                        )}
                        <label className="block">
                            <span className="text-foreground text-xs font-semibold">
                                Email address
                            </span>
                            <span className="relative block">
                                <Mail
                                    size={16}
                                    className="text-muted absolute top-1/2 left-4 -translate-y-1/2"
                                />
                                <input
                                    required
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    autoComplete="email"
                                    placeholder="you@example.com"
                                    className={`${inputClass} pl-11`}
                                />
                            </span>
                        </label>
                        <label className="block">
                            <span className="text-foreground flex items-center justify-between gap-2 text-xs font-semibold">
                                Password
                                {mode === "register" && (
                                    <span className="text-muted font-normal">
                                        At least 10 characters
                                    </span>
                                )}
                            </span>
                            <span className="relative block">
                                <LockKeyhole
                                    size={16}
                                    className="text-muted absolute top-1/2 left-4 -translate-y-1/2"
                                />
                                <input
                                    required
                                    minLength={mode === "register" ? 10 : 1}
                                    type={showPassword ? "text" : "password"}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    autoComplete={
                                        mode === "login" ? "current-password" : "new-password"
                                    }
                                    placeholder="Enter your password"
                                    className={`${inputClass} pr-12 pl-11`}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword((visible) => !visible)}
                                    className="text-muted hover:bg-surface-light hover:text-foreground absolute top-1/2 right-3 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg transition"
                                    aria-label={showPassword ? "Hide password" : "Show password"}
                                    aria-pressed={showPassword}
                                >
                                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                                </button>
                            </span>
                        </label>
                        {error && (
                            <div
                                role="alert"
                                className="rounded-xl border border-red-400/20 bg-red-400/10 px-4 py-3 text-sm text-red-300"
                            >
                                {error}
                            </div>
                        )}
                        <button
                            disabled={busy}
                            className="group bg-primary text-background hover:bg-primary-hover flex h-12 w-full items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold transition disabled:cursor-wait disabled:opacity-60"
                        >
                            {busy
                                ? "Please wait…"
                                : mode === "login"
                                  ? "Sign in"
                                  : "Create account"}
                            {!busy && (
                                <ArrowRight
                                    size={16}
                                    className="transition-transform group-hover:translate-x-1"
                                />
                            )}
                        </button>
                    </form>

                    <p className="text-muted mt-7 text-center text-sm">
                        {mode === "login" ? "New to Carboo?" : "Already have an account?"}{" "}
                        <Link
                            className="text-primary hover:text-primary-hover font-bold transition"
                            href={mode === "login" ? "/register" : "/login"}
                        >
                            {mode === "login" ? "Create an account" : "Sign in"}
                        </Link>
                    </p>
                </section>
            </div>
        </main>
    );
}
