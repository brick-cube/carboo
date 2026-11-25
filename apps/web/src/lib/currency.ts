export function formatCad(amount: number | string, fractionDigits = 2) {
    const formatted = new Intl.NumberFormat("en-CA", {
        minimumFractionDigits: fractionDigits,
        maximumFractionDigits: fractionDigits,
    }).format(Number(amount));

    return `C$${formatted}`;
}
