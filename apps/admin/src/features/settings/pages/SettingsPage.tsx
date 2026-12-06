import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { CircleAlert, Mail, Send } from "lucide-react";
import api from "../../../lib/api";
import { getApiErrorMessage } from "../../../lib/error-message";

type Settings = { siteUrl: string; defaultCurrency: string; defaultTimeZone: string; email: { configured: boolean; host: string | null; port: number; secure: boolean; sender: string | null; authenticated: boolean } };
function unwrap(response: any) { return response?.data?.data ?? response?.data; }

export default function SettingsPage() {
    const [email, setEmail] = useState("");
    const [notice, setNotice] = useState("");
    const query = useQuery({ queryKey: ["admin-settings"], queryFn: async () => unwrap(await api.get("/settings")) as Settings });
    const test = useMutation({ mutationFn: () => api.post("/settings/email/test", { email }), onSuccess: () => setNotice("Test email sent."), onError: (error: unknown) => setNotice(getApiErrorMessage(error, "Could not send a test email.")) });
    const settings = query.data;
    return <main className="space-y-6">
        <header><p className="text-xs font-bold tracking-[.18em] text-orange-600 uppercase">System</p><h1 className="mt-1 text-2xl font-bold text-slate-900">Settings</h1><p className="mt-1 text-sm text-slate-500">Review site defaults and verify transactional email delivery.</p></header>
        {query.isError && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">Could not load settings.</p>}
        {settings && <section className="grid gap-4 sm:grid-cols-3">{[["Website URL", settings.siteUrl], ["Default currency", settings.defaultCurrency], ["Default timezone", settings.defaultTimeZone]].map(([label, value]) => <article key={label} className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</p><p className="mt-2 break-all font-semibold text-slate-900">{value}</p></article>)}</section>}
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-start gap-3"><span className="rounded-xl bg-amber-50 p-3 text-amber-700"><Mail size={20} /></span><div className="flex-1"><h2 className="font-semibold text-slate-900">Booking email service</h2><p className="mt-1 text-sm text-slate-500">Booking confirmations, cancellation updates and 30 minute trip reminders use the API’s SMTP settings.</p></div>{settings?.email.configured ? <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800"><CircleAlert size={14} /> Configured · not verified</span> : <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700"><CircleAlert size={14} /> Not configured</span>}</div>
            <dl className="mt-6 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2"><div><dt className="text-xs text-slate-400">SMTP host</dt><dd className="mt-1 text-sm font-medium text-slate-800">{settings?.email.host ?? "Not set"}</dd></div><div><dt className="text-xs text-slate-400">SMTP port</dt><dd className="mt-1 text-sm font-medium text-slate-800">{settings?.email.port ?? "—"} · {settings?.email.secure ? "TLS" : "STARTTLS"}</dd></div><div><dt className="text-xs text-slate-400">From address</dt><dd className="mt-1 text-sm font-medium text-slate-800">{settings?.email.sender ?? "Not set"}</dd></div><div><dt className="text-xs text-slate-400">SMTP authentication</dt><dd className="mt-1 text-sm font-medium text-slate-800">{settings?.email.authenticated ? "Configured" : "Not configured"}</dd></div></dl>
            <div className="mt-5 rounded-xl bg-slate-50 p-4"><p className="text-sm font-semibold text-slate-800">Configure in the API environment</p><code className="mt-2 block overflow-x-auto text-xs leading-6 text-slate-600">SMTP_HOST=smtp.gmail.com<br/>SMTP_PORT=587<br/>SMTP_SECURE=false<br/>SMTP_USER=your-full-email-address<br/>SMTP_PASS=your-app-password<br/>SMTP_FROM=your-verified-sender-address</code><p className="mt-2 text-xs text-slate-500">Use a real sender address authorized by your mail provider. Restart the API after changing environment values. Passwords are never returned to this page.</p></div>
            <form onSubmit={(event) => { event.preventDefault(); setNotice(""); test.mutate(); }} className="mt-5 flex flex-col gap-3 sm:flex-row"><input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Send test to email address" className="min-w-0 flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-amber-400" /><button disabled={!settings?.email.configured || test.isPending} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#ffcc00] px-4 py-3 text-sm font-semibold text-slate-900 disabled:cursor-not-allowed disabled:opacity-50"><Send size={16} />{test.isPending ? "Sending…" : "Send test email"}</button></form>
            {notice && <p role="status" className="mt-3 text-sm text-slate-600">{notice}</p>}
        </section>
    </main>;
}
