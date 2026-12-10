import type { Metadata, Viewport } from "next";
import { SiteFooter } from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import { InstallAppPrompt } from "@/components/layout/InstallAppPrompt";
import { ServiceWorkerRegistration } from "@/components/layout/ServiceWorkerRegistration";
import "./globals.css";
import { Suspense } from "react";

export const metadata: Metadata = {
    title: "M Fly — Better rides between cities",
    description:
        "Find comfortable car and van trips across Canada. Compare departure times, fares and seats.",
    manifest: "/manifest.webmanifest",
    appleWebApp: {
        capable: true,
        title: "M Fly",
        statusBarStyle: "black-translucent",
    },
    icons: {
        icon: "/logo.png",
        apple: "/logo.png",
    },
};

export const viewport: Viewport = {
    width: "device-width",
    initialScale: 1,
    themeColor: "#111111",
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
                <InstallAppPrompt />
                <ServiceWorkerRegistration />
            </body>
        </html>
    );
}
