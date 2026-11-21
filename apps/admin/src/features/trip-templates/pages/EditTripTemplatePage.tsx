import { useParams } from "react-router-dom";
import { TripTemplateForm } from "../components/TripTemplateForm";
import { useTripTemplate, useUpdateTripTemplate } from "../hooks/useTripTemplates";
export function EditTripTemplatePage() {
    const { id = "" } = useParams();
    const query = useTripTemplate(id);
    const mutation = useUpdateTripTemplate();
    if (query.isLoading)
        return <div className="p-8 text-sm text-slate-500">Loading trip template...</div>;
    if (query.isError || !query.data)
        return (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
                Unable to load this trip template.
            </div>
        );
    return (
        <div className="mx-auto max-w-6xl space-y-5">
            <div>
                <p className="text-xs font-semibold tracking-[.16em] text-orange-600 uppercase">
                    Operations / Trip templates
                </p>
                <h1 className="mt-1 text-2xl font-bold text-slate-900">Edit trip template</h1>
                <p className="mt-1 text-sm text-slate-500">
                    Update the recurring service schedule, stop timings and fares.
                </p>
            </div>
            <TripTemplateForm
                initialTemplate={query.data}
                onSubmit={(payload) => mutation.mutateAsync({ id, payload })}
                isSaving={mutation.isPending}
                submitLabel="Save changes"
            />
        </div>
    );
}
