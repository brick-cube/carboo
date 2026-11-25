import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { BarChart3, CalendarDays, CreditCard, Users } from "lucide-react";
import api from "../../../lib/api";

type Analytics = {
    bookings: number; confirmedBookings: number; guestBookings: number; accountBookings: number;
    revenue: number | string; successfulPayments: number; pendingCancellations: number;
    newCustomers: number; upcomingTrips: number;
    dailyRevenue: { day: string; amount: number | string; count: number }[];
};
function unwrap(response: any) { return response?.data?.data ?? response?.data; }
function cad(value: number | string) { return new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" }).format(Number(value ?? 0)).replace("CA$", "C$"); }

export default function ReportsPage() {
    const today = new Date().toISOString().slice(0, 10);
    const monthAgo = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
    const [from, setFrom] = useState(monthAgo);
    const [to, setTo] = useState(today);
    const query = useQuery({ queryKey: ["admin-analytics", from, to], queryFn: async () => unwrap(await api.get("/analytics", { params: { from, to } })) as Analytics });
    const data = query.data;
    const metrics = [
        ["Revenue", data ? cad(data.revenue) : "—", `${data?.successfulPayments ?? 0} successful payments`, CreditCard],
        ["Bookings", data?.bookings ?? "—", `${data?.confirmedBookings ?? 0} confirmed`, CalendarDays],
        ["Customers", data?.newCustomers ?? "—", `${data?.guestBookings ?? 0} guest bookings`, Users],
        ["Upcoming trips", data?.upcomingTrips ?? "—", `${data?.pendingCancellations ?? 0} cancellation requests`, BarChart3],
    ] as const;
    return <main className="space-y-6">
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-xs font-bold tracking-[.18em] text-orange-600 uppercase">Performance</p><h1 className="mt-1 text-2xl font-bold text-slate-900">Reports & analytics</h1><p className="mt-1 text-sm text-slate-500">Bookings and collected revenue for the selected period.</p></div><div className="flex gap-2"><label className="text-xs text-slate-500">From<input type="date" value={from} onChange={(event) => setFrom(event.target.value)} className="mt-1 block rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800" /></label><label className="text-xs text-slate-500">To<input type="date" value={to} onChange={(event) => setTo(event.target.value)} className="mt-1 block rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800" /></label></div></header>
        {query.isError && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">Could not load reports. Check your API connection and administrator permissions.</p>}
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{metrics.map(([title, value, hint, Icon]) => <article key={title} className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex justify-between"><span className="text-sm text-slate-500">{title}</span><Icon size={18} className="text-orange-500" /></div><p className="mt-4 text-2xl font-bold text-slate-900">{query.isLoading ? "…" : value}</p><p className="mt-1 text-xs text-slate-500">{hint}</p></article>)}</section>
        <section className="rounded-2xl border border-slate-200 bg-white p-5"><h2 className="font-semibold text-slate-900">Daily collected revenue</h2><p className="mt-1 text-xs text-slate-500">Successful Stripe payments, grouped by payment date.</p>{query.isLoading ? <p className="py-12 text-center text-sm text-slate-400">Loading analytics…</p> : !data?.dailyRevenue.length ? <p className="py-12 text-center text-sm text-slate-400">No successful payments in this period.</p> : <div className="mt-6 space-y-3">{data.dailyRevenue.map((day) => { const max = Math.max(...data.dailyRevenue.map((item) => Number(item.amount)), 1); return <div key={day.day} className="grid grid-cols-[100px_1fr_110px] items-center gap-3 text-xs"><span className="text-slate-500">{new Intl.DateTimeFormat("en-CA", { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(day.day))}</span><div className="h-3 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-[#ffcc00]" style={{ width: `${Math.max(2, Number(day.amount) / max * 100)}%` }} /></div><span className="text-right font-semibold text-slate-800">{cad(day.amount)}</span></div>; })}</div>}</section>
    </main>;
}
