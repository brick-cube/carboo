type ApiErrorDetail = { field?: unknown; message?: unknown };
type ApiErrorBody = {
    message?: unknown;
    error?: { message?: unknown; code?: unknown; details?: unknown };
    details?: unknown;
};

function text(value: unknown): string | undefined {
    return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

export function getApiErrorMessage(error: unknown, fallback = "Something went wrong. Please try again.") {
    const candidate = error as {
        response?: { status?: number; data?: ApiErrorBody };
        message?: string;
    } | null;
    const body = candidate?.response?.data;
    const message = text(body?.error?.message) ?? text(body?.message);
    const details = body?.error?.details ?? body?.details;

    if (Array.isArray(details) && details.length) {
        const detailText = details
            .map((detail) => {
                if (!detail || typeof detail !== "object") return text(detail);
                const item = detail as ApiErrorDetail;
                const itemMessage = text(item.message);
                if (!itemMessage) return undefined;
                const field = text(item.field);
                return field ? `${field}: ${itemMessage}` : itemMessage;
            })
            .filter((item): item is string => Boolean(item));
        if (detailText.length) return `${message ?? "Please review the following:"} ${detailText.join(" ")}`;
    }

    if (message) return message;

    const status = candidate?.response?.status;
    if (status === 400 || status === 422) return "Please check the information and try again.";
    if (status === 401) return "Your session has expired. Please sign in again.";
    if (status === 403) return "You don’t have permission to do that.";
    if (status === 404) return "The requested item could not be found. It may have been removed.";
    if (status === 409) return "This change conflicts with existing data. Review related trips or bookings and try again.";
    if (status === 429) return "Too many requests. Please wait a moment and try again.";
    if (status && status >= 500) return "The server couldn’t complete the request. Please try again shortly.";

    const errorMessage = text(candidate?.message);
    if (errorMessage && !/^request failed with status code \d+$/i.test(errorMessage)) {
        return errorMessage;
    }
    return fallback;
}
