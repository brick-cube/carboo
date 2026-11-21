import { RouteForm } from "../components/RouteForm";
import { useCreateRoute } from "../hooks/useRoutes";
export function CreateRoutePage() {
    const mutation = useCreateRoute();
    return (
        <div className="mx-auto max-w-5xl space-y-5">
            <div>
                <p className="text-xs font-semibold tracking-[.16em] text-orange-600 uppercase">
                    Operations / Routes
                </p>
                <h1 className="mt-1 text-2xl font-bold text-slate-900">Create route</h1>
                <p className="mt-1 text-sm text-slate-500">
                    Define the journey and arrange its stops in travel order.
                </p>
            </div>
            <RouteForm
                onSubmit={(payload) => mutation.mutateAsync(payload)}
                isSaving={mutation.isPending}
                submitLabel="Create route"
            />
        </div>
    );
}
