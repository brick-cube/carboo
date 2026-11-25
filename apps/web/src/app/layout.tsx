import type { Metadata } from "next";
import { SiteFooter } from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import "./globals.css";
import { Suspense } from "react";

export const metadata: Metadata = {
    title: "Carboo — Better rides between cities",
    description:
        "Find comfortable car and van trips across Canada. Compare departure times, fares and seats.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
    return (
        <html lang="en" className="min-h-full antialiased">
            <body className="flex min-h-screen flex-col">
                <Suspense fallback={<div className="bg-background h-20 w-full" />}>
                    <SiteHeader />
                </Suspense>
                <main className="w-full flex-1">{children}</main>

                <SiteFooter />
            </body>
        </html>
    );
}
