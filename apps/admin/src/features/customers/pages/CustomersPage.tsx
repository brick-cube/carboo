import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Search, Users } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { adminDataApi, statusTone } from "../../../lib/adminData";
import BookingTabs from "../../bookings/components/BookingTabs";

export default function CustomersPage() {
    const [search, setSearch] = useState("");
    const [type, setType] = useState("ALL");
    const [status, setStatus] = useState("ALL");
    const [from, setFrom] = useState("");
    const [to, setTo] = useState("");
    const [page, setPage] = useState(1);
    const params = useMemo(
        () => ({
            page,
            limit: 20,
            search: search || undefined,
            type: type === "ALL" ? undefined : type,
            status: status === "ALL" ? undefined : status,
            from: from || undefined,
            to: to || undefined,
        }),
        [page, search, type, status, from, to],
    );
    const query = useQuery({
        queryKey: ["admin-customers", params],
        queryFn: () => adminDataApi.customers(params),
    });
    const data = query.data;
    return (
        <div className="space-y-5">
            <header>
                <p className="text-xs font-bold tracking-[.18em] text-orange-600 uppercase">
                    Booking management
                </p>
                <h1 className="mt-1 text-2xl font-bold text-slate-900">Customers</h1>
                <p className="mt-1 text-sm text-slate-500">
                    One customer directory for registered accounts and guest checkout contacts.
                </p>
            </header>
            <BookingTabs />
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <div className="flex flex-col gap-3 border-b border-slate-100 p-4">
                    <div className="relative">
                        <Search
                            size={17}
                            className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
                        />
                        <input
                            value={search}
                            onChange={(e) => {
                                setSearch(e.target.value);
                                setPage(1);
                            }}
                            placeholder="Search name, email or phone…"
                            className="w-full rounded-xl border border-slate-200 py-2.5 pr-3 pl-10 text-sm outline-none focus:border-orange-400"
                        />
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <select
                            value={type}
                            onChange={(e) => {
                                setType(e.target.value);
                                if (e.target.value === "GUEST") setStatus("ALL");
                                setPage(1);
                            }}
                            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                        >
                            <option value="ALL">All customers</option>
                            <option value="ACCOUNT">Registered accounts</option>
                            <option value="GUEST">Guest customers</option>
                        </select>
                        <select
                            value={status}
                            onChange={(e) => {
                                setStatus(e.target.value);
                                setPage(1);
                            }}
                            disabled={type === "GUEST"}
                            className="rounded-xl border border-slate-200 px-3 py-2 text-sm disabled:opacity-50"
                        >
                            <option value="ALL">All account statuses</option>
                            <option value="ACTIVE">Active</option>
                            <option value="INACTIVE">Inactive</option>
                            <option value="BLOCKED">Blocked</option>
                        </select>
                        <label className="flex items-center gap-2 rounded-xl border border-slate-200 px-3">
                            <span className="text-xs text-slate-400">Last activity from</span>
                            <input
                                type="date"
                                aria-label="Activity from"
                                value={from}
                                onChange={(e) => {
                                    setFrom(e.target.value);
                                    setPage(1);
                                }}
                                className="bg-transparent py-2 text-sm outline-none"
                            />
                        </label>
                        <label className="flex items-center gap-2 rounded-xl border border-slate-200 px-3">
                            <span className="text-xs text-slate-400">to</span>
                            <input
                                type="date"
                                aria-label="Activity to"
                                value={to}
                                onChange={(e) => {
                                    setTo(e.target.value);
                                    setPage(1);
                                }}
                                className="bg-transparent py-2 text-sm outline-none"
                            />
                        </label>
                    </div>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[850px] text-left text-sm">
                        <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] tracking-wide text-slate-400 uppercase">
                            <tr>
                                {[
                                    "Customer",
                                    "Type",
                                    "Account status",
                                    "Bookings",
                                    "Last activity",
                                ].map((h) => (
                                    <th key={h} className="px-4 py-3 font-semibold">
                                        {h}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {query.isLoading ? (
                                <tr>
                                    <td
                                        colSpan={5}
                                        className="px-4 py-14 text-center text-slate-500"
                                    >
                                        Loading customers…
                                    </td>
                                </tr>
                            ) : query.isError ? (
                                <tr>
                                    <td
                                        colSpan={5}
                                        className="px-4 py-14 text-center text-rose-600"
                                    >
                                        Could not load customers.
                                    </td>
                                </tr>
                            ) : !data?.items.length ? (
                                <tr>
                                    <td
                                        colSpan={5}
                                        className="px-4 py-14 text-center text-slate-500"
                                    >
                                        <Users size={22} className="mx-auto mb-2 text-slate-300" />
                                        No customers match these filters.
                                    </td>
                                </tr>
                            ) : (
                                data.items.map((c) => (
                                    <tr key={c.id} className="hover:bg-slate-50/70">
                                        <td className="px-4 py-4">
                                            <p className="font-semibold text-slate-900">
                                                {c.name || "—"}
                                            </p>
                                            <p className="mt-1 text-xs text-slate-500">{c.email}</p>
                                            <p className="mt-1 text-xs text-slate-400">
                                                {c.phone || "No phone provided"}
                                            </p>
                                        </td>
                                        <td className="px-4 py-4">
                                            <span
                                                className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${c.registered ? "bg-indigo-50 text-indigo-700" : "bg-slate-100 text-slate-600"}`}
                                            >
                                                {c.registered ? "Registered" : "Guest"}
                                            </span>
                                        </td>
                                        <td className="px-4 py-4">
                                            {c.account_status ? (
                                                <span
                                                    className={`rounded-full px-2 py-1 text-[10px] font-bold ring-1 ring-inset ${statusTone(c.account_status)}`}
                                                >
                                                    {c.account_status}
                                                </span>
                                            ) : (
                                                <span className="text-xs text-slate-400">—</span>
                                            )}
                                        </td>
                                        <td className="px-4 py-4 font-semibold text-slate-700">
                                            {c.bookings}
                                        </td>
                                        <td className="px-4 py-4 text-xs text-slate-500">
                                            {c.last_activity
                                                ? new Intl.DateTimeFormat("en-CA", {
                                                      dateStyle: "medium",
                                                      timeStyle: "short",
                                                  }).format(new Date(c.last_activity))
                                                : "No activity"}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
                <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-xs text-slate-500">
                    <span>
                        {data?.pagination.total ?? 0} customers · Page{" "}
                        {data?.pagination.page ?? page} of {data?.pagination.totalPages ?? 1}
                    </span>
                    <div className="flex gap-2">
                        <button
                            disabled={page <= 1 || query.isFetching}
                            onClick={() => setPage((p) => p - 1)}
                            className="rounded-lg border border-slate-200 p-2 disabled:opacity-40"
                        >
                            <ChevronLeft size={15} />
                        </button>
                        <button
                            disabled={
                                page >= (data?.pagination.totalPages ?? 1) || query.isFetching
                            }
                            onClick={() => setPage((p) => p + 1)}
                            className="rounded-lg border border-slate-200 p-2 disabled:opacity-40"
                        >
                            <ChevronRight size={15} />
                        </button>
                    </div>
                </div>
            </section>
        </div>
    );
}
