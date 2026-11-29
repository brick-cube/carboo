import { Check, LockKeyhole } from "lucide-react";
import type { Hold } from "./trip-detail.types";
type Props = { hold: Hold; timeZone: string; busy: boolean; error?: string; onPay: () => void };
export default function BookingConfirmation({ hold, timeZone, busy, error, onPay }: Props) {
    const expiry = new Intl.DateTimeFormat("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
        timeZone,
    }).format(new Date(hold.expiresAt));
    return (
        <div className="space-y-3">
            <div className="border-primary/20 bg-primary/5 rounded-xl border p-4">
                <div className="text-primary flex items-center gap-2 text-sm font-bold">
                    <Check size={17} />
                    Seats successfully held
                </div>
                <p className="text-muted-foreground mt-2 text-xs">
                    Booking reference: <strong>{hold.bookingCode}</strong>
                </p>
                <p className="text-muted-foreground mt-1 text-xs">Hold expires at {expiry}</p>
            </div>
            {error && (
                <p role="alert" className="rounded-lg bg-red-50 p-3 text-xs text-red-700">
                    {error}
                </p>
            )}
            {error && (
                <button
                    type="button"
                    onClick={onPay}
                    disabled={busy}
                    className="btn-secondary flex w-full items-center justify-center gap-2 disabled:opacity-50"
                >
                    Retry secure checkout
                    <LockKeyhole size={15} />
                </button>
            )}
        </div>
    );
}
