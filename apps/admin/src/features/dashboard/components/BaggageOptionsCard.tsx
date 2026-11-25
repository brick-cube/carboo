import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Luggage, Plus, Save, Trash2 } from "lucide-react";
import api from "../../../lib/api";

type BaggageOption = { id?: string; weightKg: number; price: number };
const inputClass =
    "w-full rounded-lg border border-zinc-200 bg-white px-3 py-2.5 text-sm text-zinc-800 outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100";

export default function BaggageOptionsCard() {
    const queryClient = useQueryClient();
    const [options, setOptions] = useState<BaggageOption[]>([]);
    const query = useQuery({
        queryKey: ["dashboard", "baggage-options"],
        queryFn: async () => {
            const response = await api.get("/baggage-options");
            return (response.data?.data?.options ?? []) as Array<{
                id: string;
                weightKg: string | number;
                price: string | number;
            }>;
        },
    });

    useEffect(() => {
        if (query.data)
            setOptions(
                query.data.map((option) => ({
                    id: option.id,
                    weightKg: Number(option.weightKg),
                    price: Number(option.price),
                })),
            );
    }, [query.data]);

    const save = useMutation({
        mutationFn: async () =>
            api.put("/baggage-options", {
                options: options.map(({ id, weightKg, price }) => ({
                    ...(id ? { id } : {}),
                    weightKg: Number(weightKg),
                    price: Number(price),
                })),
            }),
        onSuccess: async () =>
            queryClient.invalidateQueries({ queryKey: ["dashboard", "baggage-options"] }),
    });

    function update(index: number, field: "weightKg" | "price", value: number) {
        save.reset();
        setOptions((current) =>
            current.map((option, i) => (i === index ? { ...option, [field]: value } : option)),
        );
    }

    const isValid =
        options.length > 0 &&
        options.every((option) => option.weightKg > 0 && option.price >= 0) &&
        new Set(options.map((option) => option.weightKg)).size === options.length;

    return (
        <section className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-100 px-5 py-4">
                <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                        <Luggage size={19} />
                    </div>
                    <div>
                        <h2 className="font-semibold text-zinc-950">Baggage pricing</h2>
                        <p className="mt-0.5 text-xs text-zinc-500">
                            Set the baggage allowance and CAD price per passenger.
                        </p>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={() => {
                        save.reset();
                        setOptions((current) => [...current, { weightKg: 0, price: 0 }]);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
                >
                    <Plus size={14} /> Add tier
                </button>
            </div>

            {query.isLoading ? (
                <div className="px-5 py-7 text-sm text-zinc-400">Loading baggage prices…</div>
            ) : query.isError ? (
                <div role="alert" className="px-5 py-6 text-sm text-red-600">
                    Could not load baggage options. Please refresh the dashboard.
                </div>
            ) : (
                <div className="p-5">
                    <div className="mb-3 hidden grid-cols-[1fr_1fr_40px] gap-3 px-1 text-[10px] font-semibold tracking-wider text-zinc-400 uppercase sm:grid">
                        <span>Maximum baggage weight</span>
                        <span>Price per passenger (CAD)</span>
                        <span />
                    </div>
                    <div className="space-y-2.5">
                        {options.map((option, index) => (
                            <div
                                key={option.id ?? `new-${index}`}
                                className="grid grid-cols-[1fr_1fr_36px] items-end gap-2 sm:gap-3"
                            >
                                <label className="min-w-0 text-[10px] font-medium text-zinc-500">
                                    Weight (kg)
                                    <input
                                        required
                                        type="number"
                                        min="0.1"
                                        max="100"
                                        step="0.1"
                                        value={option.weightKg || ""}
                                        onChange={(event) =>
                                            update(index, "weightKg", Number(event.target.value))
                                        }
                                        className={`${inputClass} mt-1`}
                                        placeholder="10"
                                    />
                                </label>
                                <label className="min-w-0 text-[10px] font-medium text-zinc-500">
                                    Price (CAD)
                                    <input
                                        required
                                        type="number"
                                        min="0"
                                        max="100000"
                                        step="0.01"
                                        value={option.price}
                                        onChange={(event) =>
                                            update(index, "price", Number(event.target.value))
                                        }
                                        className={`${inputClass} mt-1`}
                                        placeholder="0.00"
                                    />
                                </label>
                                <button
                                    type="button"
                                    aria-label={`Remove ${option.weightKg} kg baggage tier`}
                                    onClick={() => {
                                        save.reset();
                                        setOptions((current) =>
                                            current.filter((_, i) => i !== index),
                                        );
                                    }}
                                    className="mb-0.5 flex h-10 w-9 items-center justify-center rounded-lg text-zinc-400 hover:bg-red-50 hover:text-red-600"
                                >
                                    <Trash2 size={15} />
                                </button>
                            </div>
                        ))}
                        {options.length === 0 && (
                            <p className="rounded-lg bg-amber-50 px-4 py-3 text-xs text-amber-800">
                                Add at least one baggage tier before saving.
                            </p>
                        )}
                    </div>
                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-4">
                        <div className="text-xs">
                            {save.isSuccess && (
                                <span className="text-emerald-700">Baggage prices saved.</span>
                            )}
                            {save.isError && (
                                <span role="alert" className="text-red-600">
                                    Could not save baggage prices. Check values and try again.
                                </span>
                            )}
                            {!save.isError && !save.isSuccess && (
                                <span className="text-zinc-400">
                                    Prices are applied per passenger at booking.
                                </span>
                            )}
                        </div>
                        <button
                            type="button"
                            disabled={!isValid || save.isPending || query.isLoading}
                            onClick={() => save.mutate()}
                            className="inline-flex items-center gap-2 rounded-lg bg-[#ff5a1f] px-4 py-2.5 text-xs font-semibold text-white shadow-sm shadow-orange-500/20 hover:bg-[#eb4b13] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <Save size={14} />
                            {save.isPending ? "Saving…" : "Save baggage pricing"}
                        </button>
                    </div>
                </div>
            )}
        </section>
    );
}
