import { CheckoutForm } from "@/components/CheckoutForm";
export default async function CheckoutPage({
    searchParams,
}: {
    searchParams: Promise<Record<string, string | undefined>>;
}) {
    return <CheckoutForm params={await searchParams} />;
}
