import { useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import Header from "./Header";

export default function AdminLayout() {
    const [sidebarOpen, setSidebarOpen] = useState(false);

    return (
        <div className="min-h-screen bg-[#f8f9fb]">
            <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

            <div className="min-h-screen lg:pl-[260px]">
                <Header onMenuClick={() => setSidebarOpen(true)} />

                <main className="mx-auto w-full max-w-[1600px] p-5 sm:p-8">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}
