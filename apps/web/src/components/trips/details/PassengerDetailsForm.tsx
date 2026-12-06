"use client";

import { UserRound, Mail, Phone, ContactRound, ShieldCheck } from "lucide-react";

type Props = {
    name: string;
    email: string;
    phone: string;
    disabled?: boolean;
    onNameChange: (v: string) => void;
    onEmailChange: (v: string) => void;
    onPhoneChange: (v: string) => void;
    onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
};

const inputClass =
    "h-12 w-full rounded-xl border border-border bg-background pl-11 pr-4 text-sm font-medium text-foreground outline-none transition-all placeholder:text-muted/60 hover:border-primary/50 focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-50";

function FieldIcon({ children }: { children: React.ReactNode }) {
    return (
        <span className="text-muted pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 transition-colors">
            {children}
        </span>
    );
}

export default function PassengerDetailsForm({
    name,
    email,
    phone,
    disabled = false,
    onNameChange,
    onEmailChange,
    onPhoneChange,
    onSubmit,
}: Props) {
    return (
        <section className="surface overflow-hidden rounded-2xl">
            {/* Header */}
            <div className="border-border flex items-start gap-3 border-b px-4 py-4 sm:px-5">
                <div className="border-primary/20 bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-xl border">
                    <ContactRound size={19} />
                </div>

                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-foreground text-sm font-bold">Passenger details</h2>
                        <span className="bg-primary/10 text-primary rounded-md px-2 py-0.5 text-[9px] font-bold tracking-wider uppercase">
                            Required
                        </span>
                    </div>

                    <p className="text-muted mt-1 text-[12px] leading-relaxed">
                        Enter your contact information for trip updates.
                    </p>
                </div>
            </div>

            {/* Form */}
            <form id="trip-booking-form" noValidate onSubmit={onSubmit} className="p-4 sm:p-5">
                <div className="grid gap-4 sm:grid-cols-2">
                    {/* Full name */}
                    <label className="block min-w-0 sm:col-span-2">
                        <span className="text-muted mb-2 block text-[10px] font-bold tracking-[0.13em] uppercase">
                            Full name
                            <span className="text-primary ml-1">*</span>
                        </span>

                        <div className="relative">
                            <FieldIcon>
                                <UserRound size={17} />
                            </FieldIcon>

                            <input
                                required
                                minLength={2}
                                maxLength={100}
                                value={name}
                                onChange={(e) => onNameChange(e.target.value)}
                                autoComplete="name"
                                disabled={disabled}
                                className={inputClass}
                                placeholder="Enter your full name"
                            />
                        </div>
                    </label>

                    {/* Email */}
                    <label className="block min-w-0">
                        <span className="text-muted mb-2 block text-[10px] font-bold tracking-[0.13em] uppercase">
                            Email address
                            <span className="text-primary ml-1">*</span>
                        </span>

                        <div className="relative">
                            <FieldIcon>
                                <Mail size={17} />
                            </FieldIcon>

                            <input
                                required
                                type="email"
                                maxLength={255}
                                value={email}
                                onChange={(e) => onEmailChange(e.target.value)}
                                autoComplete="email"
                                disabled={disabled}
                                className={inputClass}
                                placeholder="you@example.com"
                            />
                        </div>
                    </label>

                    {/* Phone */}
                    <label className="block min-w-0">
                        <span className="text-muted mb-2 block text-[10px] font-bold tracking-[0.13em] uppercase">
                            Mobile number
                            <span className="text-primary ml-1">*</span>
                        </span>

                        <div className="relative">
                            <FieldIcon>
                                <Phone size={17} />
                            </FieldIcon>

                            <input
                                required
                                type="tel"
                                inputMode="tel"
                                value={phone}
                                onChange={(e) => onPhoneChange(e.target.value)}
                                autoComplete="tel"
                                disabled={disabled}
                                className={inputClass}
                                placeholder="+1 416 555 0123"
                            />
                        </div>
                        <span className="text-muted mt-1.5 block text-[11px]">Required for booking updates. Canadian numbers can be entered with or without +1.</span>
                    </label>
                </div>

                {/* Privacy note */}
                <div className="border-border mt-5 flex items-start gap-2.5 border-t pt-4">
                    <ShieldCheck size={15} className="text-primary mt-0.5 shrink-0" />

                    <p className="text-muted text-[12px] leading-relaxed">
                        Your contact details are used to manage your booking.
                    </p>
                </div>
            </form>
        </section>
    );
}
