import { useParams } from "react-router-dom";
import { RouteForm } from "../components/RouteForm";
import { useRoute, useUpdateRoute } from "../hooks/useRoutes";
export function EditRoutePage() {
    const { id = "" } = useParams();
    const query = useRoute(id);
    const mutation = useUpdateRoute();
    if (query.isLoading) return <div className="p-8 text-sm text-slate-500">Loading route...</div>;
    if (query.isError || !query.data)
        return (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
                Unable to load this route. It may have been removed or you may not have permission.
            </div>
        );
    return (
        <div className="mx-auto max-w-5xl space-y-5">
            <div>
                <p className="text-xs font-semibold tracking-[.16em] text-orange-600 uppercase">
                    Operations / Routes
                </p>
                <h1 className="mt-1 text-2xl font-bold text-slate-900">Edit route</h1>
                <p className="mt-1 text-sm text-slate-500">
                    Update route details and stop sequence.
                </p>
            </div>
            <RouteForm
                initialRoute={query.data}
                onSubmit={(payload) => mutation.mutateAsync({ id, payload })}
                isSaving={mutation.isPending}
                submitLabel="Save changes"
            />
        </div>
    );
}
