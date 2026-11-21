"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import api from "@/lib/api";
export function AccessForm({ mode }: { mode: "login" | "register" }) {
    const router = useRouter();
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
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
    return (
        <div className="container" style={{ maxWidth: 480, padding: "68px 0 80px" }}>
            <section className="surface" style={{ padding: 30 }}>
                <div className="eyebrow">Carboo account</div>
                <h1 style={{ fontSize: 31, letterSpacing: "-.05em", margin: "9px 0 5px" }}>
                    {mode === "login" ? "Welcome back" : "Join the journey"}
                </h1>
                <p style={{ color: "#607673", fontSize: 14, marginBottom: 22 }}>
                    {mode === "login"
                        ? "Sign in to see your bookings and manage your trips."
                        : "Create an account for a smoother way to travel."}
                </p>
                <form onSubmit={submit}>
                    {mode === "register" && (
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
                    )}
                    <label style={{ display: "block", marginBottom: 14 }}>
                        <span className="field-label">Email</span>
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
                        <span className="field-label">
                            Password {mode === "register" && "(at least 10 characters)"}
                        </span>
                        <input
                            required
                            minLength={mode === "register" ? 10 : 1}
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            autoComplete={mode === "login" ? "current-password" : "new-password"}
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
                    <button disabled={busy} className="btn-primary" style={{ width: "100%" }}>
                        {busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}
                    </button>
                </form>
                <p style={{ fontSize: 13, color: "#607673", textAlign: "center", marginTop: 18 }}>
                    {mode === "login" ? (
                        <>
                            New to Carboo?{" "}
                            <Link style={{ color: "#126b58", fontWeight: 700 }} href="/register">
                                Create an account
                            </Link>
                        </>
                    ) : (
                        <>
                            Already have an account?{" "}
                            <Link style={{ color: "#126b58", fontWeight: 700 }} href="/login">
                                Sign in
                            </Link>
                        </>
                    )}
                </p>
            </section>
        </div>
    );
}
