
import { Suspense } from "react";
import { CheckoutForm } from "@/components/CheckoutForm";

type CheckoutPageProps = {
    searchParams: Promise<Record<string, string | undefined>>;
};

async function CheckoutContent({ searchParams }: CheckoutPageProps) {
    const params = await searchParams;

    return <CheckoutForm params={params} />;
}

export default function CheckoutPage({ searchParams }: CheckoutPageProps) {
    return (
        <Suspense
            fallback={
                <div className="min-h-screen flex items-center justify-center">
                    Loading checkout...
                </div>
            }
        >
            <CheckoutContent searchParams={searchParams} />
        </Suspense>
    );
}
