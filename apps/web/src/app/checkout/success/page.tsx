import { CheckoutSuccess } from "@/components/CheckoutSuccess";
import { Suspense } from "react";

async function SuccessPageContent({
    searchParams,
}: {
    searchParams: Promise<{ session_id?: string }>;
}) {
    const { session_id } = await searchParams;
    return <CheckoutSuccess sessionId={session_id ?? ""} />;
}

function SuccessPageFallback() {
    return (
        <main className="mx-auto flex min-h-[64vh] w-full max-w-7xl items-center justify-center px-4 pt-16 pb-16 sm:px-6 lg:px-10">
            <section className="border-border bg-surface w-full max-w-2xl animate-pulse rounded-[28px] border p-8 sm:p-12">
                <div className="bg-surface-light size-16 rounded-2xl" />
                <div className="bg-surface-light mt-7 h-3 w-32 rounded" />
                <div className="bg-surface-light mt-4 h-10 w-3/4 rounded" />
                <div className="bg-surface-light mt-4 h-4 w-full rounded" />
            </section>
        </main>
    );
}

export default function SuccessPage({
    searchParams,
}: {
    searchParams: Promise<{ session_id?: string }>;
}) {
    return (
        <Suspense fallback={<SuccessPageFallback />}>
            <SuccessPageContent searchParams={searchParams} />
        </Suspense>
    );
}
