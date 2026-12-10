"use client";

import { useEffect, useState } from "react";
import { ArrowDownToLine, Share, X } from "lucide-react";

interface InstallPromptEvent extends Event {
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

const DISMISSED_KEY = "mfly.install-prompt-dismissed";

export function InstallAppPrompt() {
    const [promptEvent, setPromptEvent] = useState<InstallPromptEvent | null>(null);
    const [visible, setVisible] = useState(false);
    const [showIosHelp, setShowIosHelp] = useState(false);
    const [isIos, setIsIos] = useState(false);
    const [isStandalone, setIsStandalone] = useState(false);

    useEffect(() => {
        const standalone = window.matchMedia("(display-mode: standalone)").matches ||
            ("standalone" in window.navigator && Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone));
        const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
            (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

        setIsStandalone(standalone);
        setIsIos(ios);
        if (standalone || localStorage.getItem(DISMISSED_KEY)) return;

        const handleBeforeInstall = (event: Event) => {
            event.preventDefault();
            setPromptEvent(event as InstallPromptEvent);
            setVisible(true);
        };
        const handleInstalled = () => {
            setVisible(false);
            setPromptEvent(null);
            setIsStandalone(true);
        };

        window.addEventListener("beforeinstallprompt", handleBeforeInstall);
        window.addEventListener("appinstalled", handleInstalled);

        if (ios) {
            const timer = window.setTimeout(() => setVisible(true), 3500);
            return () => {
                window.clearTimeout(timer);
                window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
                window.removeEventListener("appinstalled", handleInstalled);
            };
        }

        return () => {
            window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
            window.removeEventListener("appinstalled", handleInstalled);
        };
    }, []);

    if (!visible || isStandalone) return null;

    const dismiss = () => {
        localStorage.setItem(DISMISSED_KEY, "true");
        setVisible(false);
    };

    const install = async () => {
        if (!promptEvent) return;
        await promptEvent.prompt();
        const choice = await promptEvent.userChoice;
        setPromptEvent(null);
        if (choice.outcome === "accepted") setVisible(false);
    };

    return (
        <>
            <aside className="fixed inset-x-4 bottom-4 z-[70] mx-auto flex max-w-lg items-center gap-3 rounded-2xl border border-white/10 bg-[#1b1b1b] p-4 text-white shadow-[0_18px_70px_rgba(0,0,0,0.55)] sm:inset-x-auto sm:right-6 sm:bottom-6">
                <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
                    <ArrowDownToLine size={20} />
                </div>
                <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold">Add M Fly to your screen</p>
                    <p className="mt-0.5 text-xs leading-5 text-white/60">Open it like an app for quicker access to your rides.</p>
                    {isIos && showIosHelp && (
                        <p className="mt-2 flex items-start gap-2 text-xs leading-5 text-white/75">
                            <Share size={14} className="mt-0.5 shrink-0 text-primary" />
                            Tap Share in your browser, then choose “Add to Home Screen.”
                        </p>
                    )}
                </div>
                {isIos ? (
                    <button
                        type="button"
                        onClick={() => setShowIosHelp((value) => !value)}
                        className="shrink-0 rounded-full bg-primary px-3.5 py-2 text-xs font-bold text-black"
                    >
                        {showIosHelp ? "Got it" : "How to add"}
                    </button>
                ) : promptEvent ? (
                    <button
                        type="button"
                        onClick={() => void install()}
                        className="shrink-0 rounded-full bg-primary px-3.5 py-2 text-xs font-bold text-black"
                    >
                        Install
                    </button>
                ) : null}
                <button
                    type="button"
                    onClick={dismiss}
                    aria-label="Dismiss install prompt"
                    className="flex size-8 shrink-0 items-center justify-center rounded-full text-white/60 hover:bg-white/10 hover:text-white"
                >
                    <X size={17} />
                </button>
            </aside>
        </>
    );
}
