"use client";

import { useState } from "react";
import { MapPin } from "lucide-react";
import { CustomSelect } from "@/components/ui/CustomSelect";

type Props = {
    fromStop: { name: string; pickupLocations: string[] };
    toStop: { name: string; pickupLocations: string[] };
    boardingLocation: string;
    droppingLocation: string;
    disabled?: boolean;
    onBoardingChange: (value: string) => void;
    onDroppingChange: (value: string) => void;
};

export default function JourneyLocationSelector({
    fromStop,
    toStop,
    boardingLocation,
    droppingLocation,
    disabled = false,
    onBoardingChange,
    onDroppingChange,
}: Props) {
    const [dropoffSelectOpen, setDropoffSelectOpen] = useState(false);
    const showDropoffSelect = dropoffSelectOpen || Boolean(droppingLocation);

    if (!fromStop.pickupLocations.length && !toStop.pickupLocations.length) return null;

    return (
        <section className="surface overflow-hidden rounded-2xl">
            <div className="border-border flex items-center gap-3 border-b px-4 py-4 sm:px-5">
                <div className="border-primary/20 bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-xl border">
                    <MapPin size={18} />
                </div>
                <div>
                    <h2 className="text-foreground text-sm font-bold">Choose your meeting points</h2>
                    <p className="text-muted mt-1 text-[12px]">Choose a pickup point.</p>
                </div>
            </div>
            <div className="grid gap-4 p-4 sm:p-5">
                {fromStop.pickupLocations.length > 0 && (
                    <CustomSelect
                        label={`Pickup in ${fromStop.name} *`}
                        value={boardingLocation}
                        options={fromStop.pickupLocations}
                        onChange={onBoardingChange}
                        placeholder="Select a pickup point"
                        disabled={disabled}
                        frontBgBlack
                        searchable
                    />
                )}
                {toStop.pickupLocations.length > 0 && (
                    <div className="space-y-2">
                        {showDropoffSelect ? (
                            <>
                                <CustomSelect
                                    label={`Drop-off in ${toStop.name} (optional)`}
                                    value={droppingLocation}
                                    options={toStop.pickupLocations}
                                    onChange={onDroppingChange}
                                    placeholder="Select a drop-off point"
                                    disabled={disabled}
                                    frontBgBlack
                                    searchable
                                />
                                {!disabled && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setDropoffSelectOpen(false);
                                            onDroppingChange("");
                                        }}
                                        style={{ fontSize: "12px", lineHeight: "12px" }}
                                        className="text-muted hover:text-foreground text-[9px] underline underline-offset-4"
                                    >
                                        Remove drop-off location
                                    </button>
                                )}
                            </>
                        ) : (
                            <button
                                type="button"
                                disabled={disabled}
                                onClick={() => setDropoffSelectOpen(true)}
                                style={{ fontSize: "12px", lineHeight: "12px" }}
                                className="text-primary hover:text-primary-hover text-left text-[10px] font-semibold underline underline-offset-4 disabled:opacity-50"
                            >
                                Add drop-off location
                            </button>
                        )}
                    </div>
                )}
            </div>
        </section>
    );
}
