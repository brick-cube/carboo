import { CheckoutSuccess } from "@/components/CheckoutSuccess";
export default async function SuccessPage({
    searchParams,
}: {
    searchParams: Promise<{ session_id?: string }>;
}) {
    const { session_id } = await searchParams;
    return <CheckoutSuccess sessionId={session_id ?? ""} />;
}
