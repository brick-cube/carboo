import { useEffect, useState } from "react";
import { ArrowLeft, BusFront, ImagePlus, LoaderCircle, Save, Trash2 } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import type { Vehicle, VehiclePayload, VehicleStatus } from "../types/vehicle.types";
import {
    useApplyVehicleSeatConfiguration,
    useCreateVehicle,
    useUpdateVehicle,
    useUpdateVehicleStatus,
} from "../hooks/useVehicles";
import { useSeatConfigurations } from "../../seat-configurations/hooks/useSeatConfigurations";
import { getVehicleErrorMessage } from "../utils/vehicle.utils";
import api from "../../../lib/api";

export default function VehicleForm({ vehicle }: { vehicle?: Vehicle }) {
    const navigate = useNavigate();
    const createMutation = useCreateVehicle();
    const updateMutation = useUpdateVehicle();
    const updateStatusMutation = useUpdateVehicleStatus();
    const applyConfigurationMutation = useApplyVehicleSeatConfiguration();
    const isEdit = Boolean(vehicle);
    const { data: configurationsData, isLoading: configurationsLoading } = useSeatConfigurations({
        page: 1,
        limit: 100,
        isActive: true,
    });

    const [form, setForm] = useState({
        name: vehicle?.name ?? "",
        registrationNumber: vehicle?.registrationNumber ?? "",
        make: vehicle?.make ?? "",
        model: vehicle?.model ?? "",
        vehicleType: vehicle?.vehicleType ?? "CAR",
        description: vehicle?.description ?? "",
        status: vehicle?.status ?? ("ACTIVE" as VehicleStatus),
        seatConfigurationId: vehicle?.seatConfigurationId ?? "",
        amenitiesText: Array.isArray(vehicle?.amenities) ? vehicle.amenities.join(", ") : "",
        imageUrl: Array.isArray(vehicle?.images) ? String(vehicle.images[0] ?? "") : "",
    });
    const [uploadingImage, setUploadingImage] = useState(false);
    const [imageError, setImageError] = useState("");
    const [submitError, setSubmitError] = useState("");
    const mutation = isEdit ? updateMutation : createMutation;
    const busy =
        mutation.isPending ||
        updateStatusMutation.isPending ||
        applyConfigurationMutation.isPending ||
        uploadingImage;

    useEffect(() => {
        if (!vehicle) return;
        setForm((current) => ({
            ...current,
            name: vehicle.name,
            registrationNumber: vehicle.registrationNumber,
            make: vehicle.make ?? "",
            model: vehicle.model ?? "",
            vehicleType: vehicle.vehicleType ?? "CAR",
            description: vehicle.description ?? "",
            status: vehicle.status,
            seatConfigurationId: vehicle.seatConfigurationId ?? "",
            amenitiesText: Array.isArray(vehicle.amenities) ? vehicle.amenities.join(", ") : "",
            imageUrl: Array.isArray(vehicle.images) ? String(vehicle.images[0] ?? "") : "",
        }));
    }, [vehicle]);

    function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
        setForm((current) => ({ ...current, [key]: value }));
    }

    async function uploadCoverImage(file?: File) {
        if (!file) return;
        setImageError("");
        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
            setImageError("Choose a JPG, PNG, or WebP image.");
            return;
        }
        if (file.size > 10 * 1024 * 1024) {
            setImageError("The image must be 10 MB or smaller.");
            return;
        }

        setUploadingImage(true);
        try {
            const response = await api.post("/uploads/cloudinary/sign");
            const signed = response.data.data;
            const body = new FormData();
            body.append("file", file);
            body.append("api_key", signed.apiKey);
            body.append("timestamp", String(signed.timestamp));
            body.append("folder", signed.folder);
            body.append("signature", signed.signature);
            const uploaded = await fetch(
                `https://api.cloudinary.com/v1_1/${signed.cloudName}/image/upload`,
                { method: "POST", body },
            );
            const result = await uploaded.json();
            if (!uploaded.ok || !result.secure_url)
                throw new Error(result.error?.message ?? "Cloudinary could not upload this image.");
            set("imageUrl", result.secure_url);
        } catch (uploadError) {
            setImageError(
                uploadError instanceof Error
                    ? uploadError.message
                    : "Image upload failed. Please try again.",
            );
        } finally {
            setUploadingImage(false);
        }
    }

    async function submit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const payload: VehiclePayload = {
            name: form.name.trim(),
            registrationNumber: form.registrationNumber.trim().toUpperCase(),
            make: form.make.trim() || null,
            model: form.model.trim() || null,
            vehicleType: form.vehicleType || null,
            description: form.description.trim() || null,
            status: form.status,
            amenities: form.amenitiesText
                .split(",")
                .map((item) => item.trim())
                .filter(Boolean),
            images: form.imageUrl.trim() ? [form.imageUrl.trim()] : [],
        ...(!isEdit ? { seatConfigurationId: form.seatConfigurationId || null } : {}),
        };

        setSubmitError("");
        try {
            if (vehicle) {
                await updateMutation.mutateAsync({ id: vehicle.id, payload });
                if (
                    form.seatConfigurationId &&
                    form.seatConfigurationId !== vehicle.seatConfigurationId
                ) {
                    await applyConfigurationMutation.mutateAsync({
                        id: vehicle.id,
                        seatConfigurationId: form.seatConfigurationId,
                    });
                }
                if (form.status !== vehicle.status) {
                    await updateStatusMutation.mutateAsync({ id: vehicle.id, status: form.status });
                }
                navigate(`/vehicles/${vehicle.id}`);
            } else {
                const created = await createMutation.mutateAsync(payload);
                navigate(`/vehicles/${created.id}`);
            }
        } catch (error) {
            setSubmitError(getVehicleErrorMessage(error, "Could not save vehicle changes."));
        }
    }

    const error = submitError || (mutation.error ? getVehicleErrorMessage(mutation.error) : null);
    const configurations = configurationsData?.items ?? [];

    return (
        <form onSubmit={submit} className="space-y-6">
            <div className="flex items-center gap-3">
                <Link
                    to={vehicle ? `/vehicles/${vehicle.id}` : "/vehicles"}
                    className="rounded-xl border border-slate-200 p-2.5 text-slate-500 hover:bg-slate-50"
                >
                    <ArrowLeft size={18} />
                </Link>
                <div>
                    <p className="text-xs font-semibold tracking-[0.16em] text-orange-600 uppercase">
                        {isEdit ? "Fleet management" : "New fleet vehicle"}
                    </p>
                    <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">
                        {isEdit ? "Edit vehicle" : "Add a vehicle"}
                    </h1>
                </div>
            </div>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
                <div className="mb-6 flex items-center gap-3 border-b border-slate-100 pb-5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                        <BusFront size={19} />
                    </div>
                    <div>
                        <h2 className="font-semibold text-slate-900">Vehicle information</h2>
                        <p className="text-xs text-slate-500">
                            Basic identity and operational details.
                        </p>
                    </div>
                </div>
                <div className="grid gap-5 md:grid-cols-2">
                    <Field label="Vehicle name" required>
                        <input
                            required
                            maxLength={100}
                            value={form.name}
                            onChange={(e) => set("name", e.target.value)}
                            placeholder="e.g. Toronto Express 01"
                            className={inputClass}
                        />
                    </Field>
                    <Field label="Registration number" required>
                        <input
                            required
                            maxLength={30}
                            value={form.registrationNumber}
                            onChange={(e) => set("registrationNumber", e.target.value)}
                            placeholder="e.g. Ontario plate: ABCD 123"
                            className={inputClass}
                        />
                    </Field>
                    <Field label="Make">
                        <input
                            value={form.make}
                            onChange={(e) => set("make", e.target.value)}
                            placeholder="e.g. Motor Coach Industries"
                            className={inputClass}
                        />
                    </Field>
                    <Field label="Model">
                        <input
                            value={form.model}
                            onChange={(e) => set("model", e.target.value)}
                            placeholder="e.g. D4500"
                            className={inputClass}
                        />
                    </Field>
                    <Field label="Vehicle type">
                        <select
                            value={form.vehicleType}
                            onChange={(e) => set("vehicleType", e.target.value)}
                            className={inputClass}
                        >
                            <option value="CAR">Car</option>
                            <option value="VAN">Van</option>
                            <option value="BUS">Bus</option>
                            <option value="MINIBUS">Minibus</option>
                            <option value="SLEEPER">Sleeper</option>
                            <option value="OTHER">Other</option>
                        </select>
                    </Field>
                    <Field label="Status">
                        <select
                            value={form.status}
                            onChange={(e) => set("status", e.target.value as VehicleStatus)}
                            className={inputClass}
                        >
                            <option value="ACTIVE">Active</option>
                            <option value="INACTIVE">Inactive</option>
                            <option value="MAINTENANCE">Maintenance</option>
                        </select>
                    </Field>
                    <div className="md:col-span-2">
                        <Field label="Description">
                            <textarea
                                rows={3}
                                value={form.description}
                                onChange={(e) => set("description", e.target.value)}
                                placeholder="Optional vehicle notes..."
                                className={inputClass}
                            />
                        </Field>
                    </div>
                </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
                    <div className="mb-5">
                        <h2 className="font-semibold text-slate-900">Seat configuration</h2>
                        <p className="mt-1 text-sm text-slate-500">
                            {isEdit
                                ? "Choose a reusable layout to replace this vehicle’s seat layout. The current layout stays in place unless you select another configuration."
                                : "Choose a reusable layout. The API copies its seats into this vehicle as an independent snapshot."}
                        </p>
                    </div>
                    <Field label="Reusable configuration">
                        <select
                            value={form.seatConfigurationId}
                            onChange={(e) => set("seatConfigurationId", e.target.value)}
                            className={inputClass}
                            disabled={configurationsLoading}
                        >
                            <option value="">
                                {isEdit ? "Keep current seat layout" : "Create vehicle without a seat layout"}
                            </option>
                            {isEdit && vehicle?.seatConfigurationId &&
                                !configurations.some((item) => item.id === vehicle.seatConfigurationId) && (
                                    <option value={vehicle.seatConfigurationId}>
                                        {vehicle.seatConfiguration?.name ?? "Current configuration"} · current layout
                                    </option>
                                )}
                            {configurations.map((configuration) => (
                                <option key={configuration.id} value={configuration.id}>
                                    {configuration.name} ·{" "}
                                    {configuration._count?.seats ??
                                        configuration.seats?.length ??
                                        0}{" "}
                                    seats
                                </option>
                            ))}
                        </select>
                    </Field>
                    {form.seatConfigurationId && (
                        <p className="mt-3 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                            {isEdit
                                ? "Saving will replace this vehicle’s seat layout with a copy of the selected configuration."
                                : "This configuration will be copied to the vehicle. Later template changes will not automatically alter this vehicle."}
                        </p>
                    )}
                    {configurations.length === 0 && !configurationsLoading && (
                        <p className="mt-3 text-sm text-amber-700">
                            No active seat configurations found. You can create the vehicle now and
                            assign a layout later.
                        </p>
                    )}
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
                <h2 className="font-semibold text-slate-900">Amenities and images</h2>
                <p className="mt-1 text-sm text-slate-500">
                    Optional details for display and future passenger-facing pages.
                </p>
                <div className="mt-5 grid gap-5 md:grid-cols-2">
                    <Field label="Amenities">
                        <textarea
                            rows={3}
                            value={form.amenitiesText}
                            onChange={(e) => set("amenitiesText", e.target.value)}
                            placeholder="Wi-Fi, AC, USB charging, Reading light"
                            className={inputClass}
                        />
                        <span className="mt-1 block text-xs text-slate-400">
                            Separate amenities with commas.
                        </span>
                    </Field>
                    <div>
                        <span className="block text-sm font-medium text-slate-700">
                            Cover image
                        </span>
                        <div className="mt-1.5 overflow-hidden rounded-xl border border-dashed border-slate-300 bg-slate-50">
                            {form.imageUrl ? (
                                <div className="relative h-48 bg-slate-100">
                                    <img
                                        src={form.imageUrl}
                                        alt="Vehicle cover preview"
                                        className="h-full w-full object-cover"
                                    />
                                    <button
                                        type="button"
                                        disabled={uploadingImage}
                                        onClick={() => set("imageUrl", "")}
                                        className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-lg bg-white/95 px-3 py-2 text-xs font-semibold text-slate-700 shadow hover:bg-white disabled:opacity-50"
                                    >
                                        <Trash2 size={14} /> Remove
                                    </button>
                                    {uploadingImage && (
                                        <div className="absolute inset-0 grid place-items-center bg-slate-950/45 text-sm font-semibold text-white">
                                            <LoaderCircle className="mr-2 animate-spin" size={18} />{" "}
                                            Uploading image…
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <label className="flex min-h-48 cursor-pointer flex-col items-center justify-center gap-2 px-5 text-center text-slate-600 hover:bg-orange-50/50">
                                    {uploadingImage ? (
                                        <LoaderCircle
                                            size={25}
                                            className="animate-spin text-orange-500"
                                        />
                                    ) : (
                                        <ImagePlus size={26} className="text-orange-500" />
                                    )}
                                    <span className="text-sm font-semibold">
                                        {uploadingImage
                                            ? "Uploading to Cloudinary…"
                                            : "Upload a vehicle cover photo"}
                                    </span>
                                    <span className="text-xs text-slate-400">
                                        JPG, PNG, or WebP · up to 10 MB
                                    </span>
                                    <input
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp"
                                        className="sr-only"
                                        disabled={uploadingImage}
                                        onChange={(event) => {
                                            void uploadCoverImage(event.currentTarget.files?.[0]);
                                            event.currentTarget.value = "";
                                        }}
                                    />
                                </label>
                            )}
                            {form.imageUrl && !uploadingImage && (
                                <label className="block cursor-pointer border-t border-slate-200 px-4 py-3 text-center text-xs font-semibold text-orange-700 hover:bg-orange-50">
                                    Replace cover image
                                    <input
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp"
                                        className="sr-only"
                                        onChange={(event) => {
                                            void uploadCoverImage(event.currentTarget.files?.[0]);
                                            event.currentTarget.value = "";
                                        }}
                                    />
                                </label>
                            )}
                        </div>
                        <span className="mt-2 block text-xs text-slate-400">
                            The Cloudinary image URL is saved with the vehicle.
                        </span>
                        {imageError && (
                            <span
                                role="alert"
                                className="mt-2 block text-xs font-medium text-red-600"
                            >
                                {imageError}
                            </span>
                        )}
                    </div>
                </div>
            </section>

            {error && (
                <div
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                >
                    {error}
                </div>
            )}
            <div className="flex flex-col-reverse justify-end gap-3 sm:flex-row">
                <Link
                    to={vehicle ? `/vehicles/${vehicle.id}` : "/vehicles"}
                    className="rounded-xl border border-slate-200 px-5 py-3 text-center text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                    Cancel
                </Link>
                <button
                    disabled={busy}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#ff5a1f] px-6 py-3 text-sm font-semibold text-white shadow-sm shadow-orange-500/20 transition hover:bg-[#eb4b13] disabled:cursor-not-allowed disabled:opacity-60"
                >
                    <Save size={16} />
                    {busy ? "Saving..." : isEdit ? "Save changes" : "Create vehicle"}
                </button>
            </div>
        </form>
    );
}

const inputClass =
    "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-orange-400 focus:ring-4 focus:ring-orange-500/10 disabled:bg-slate-50";
function Field({
    label,
    required,
    children,
}: {
    label: string;
    required?: boolean;
    children: React.ReactNode;
}) {
    return (
        <label className="block text-sm font-medium text-slate-700">
            {label}
            {required && <span className="ml-1 text-orange-600">*</span>}
            {children}
        </label>
    );
}
