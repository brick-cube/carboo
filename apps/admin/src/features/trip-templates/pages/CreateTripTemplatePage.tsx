import { TripTemplateForm } from "../components/TripTemplateForm";
import { useCreateTripTemplate } from "../hooks/useTripTemplates";
export function CreateTripTemplatePage() {
    const mutation = useCreateTripTemplate();
    return (
        <div className="mx-auto max-w-6xl space-y-5">
            <div>
                <p className="text-xs font-semibold tracking-[.16em] text-orange-600 uppercase">
                    Operations / Trip templates
                </p>
                <h1 className="mt-1 text-2xl font-bold text-slate-900">Create trip template</h1>
                <p className="mt-1 text-sm text-slate-500">
                    Configure a recurring Canadian intercity service.
                </p>
            </div>
            <TripTemplateForm
                onSubmit={(payload) => mutation.mutateAsync(payload)}
                isSaving={mutation.isPending}
                submitLabel="Create template"
            />
        </div>
    );
}
