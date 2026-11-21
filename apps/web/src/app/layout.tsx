
import type { Metadata } from "next";
import { SiteFooter } from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import "./globals.css";

export const metadata: Metadata = {
    title: "Carboo — Better rides between cities",
    description:
        "Find comfortable car and van trips across Canada. Compare departure times, fares and seats.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
    return (
        <html lang="en" className="min-h-full antialiased">
            <body className="flex min-h-screen flex-col">
                <SiteHeader />

                <main className="flex-1 w-full">
                    {children}
                </main>

                <SiteFooter />
            </body>
        </html>
    );
}
