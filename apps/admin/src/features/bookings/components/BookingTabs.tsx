import { NavLink } from "react-router-dom";

const tabs = [
    { to: "/bookings", label: "Bookings" },
    { to: "/customers", label: "Customers" },
    { to: "/payments", label: "Payments" },
];

export default function BookingTabs() {
    return (
        <nav className="flex gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1.5">
            {tabs.map((tab) => (
                <NavLink
                    key={tab.to}
                    to={tab.to}
                    end
                    className={({ isActive }) =>
                        `rounded-lg px-4 py-2 text-sm font-semibold transition ${isActive ? "bg-orange-600 text-white shadow-sm" : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"}`
                    }
                >
                    {tab.label}
                </NavLink>
            ))}
        </nav>
    );
}
