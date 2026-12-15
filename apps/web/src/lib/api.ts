import axios from "axios";
import { notifyAuthChanged } from "@/lib/auth-events";

const baseURL = `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"}/api/v1`;
const api = axios.create({
    baseURL,
    withCredentials: true,
    headers: {
        "Content-Type": "application/json",
        "X-Carboo-Client": "web",
    },
});

let refreshRequest: Promise<string | null> | null = null;

function isPublicDiscoveryRequest(config: { method?: string; url?: string }) {
    const method = (config.method ?? "get").toLowerCase();
    const path = (config.url ?? "").split("?")[0];
    if (method !== "get" || !path.startsWith("/public/")) return false;

    return (
        path === "/public/routes" ||
        path === "/public/baggage-options" ||
        path === "/public/trips/search" ||
        /^\/public\/bookings\/[^/]+$/.test(path) ||
        /^\/public\/trips\/[^/]+$/.test(path)
    );
}

api.interceptors.request.use((config) => {
    if (isPublicDiscoveryRequest(config)) {
        delete config.headers.Authorization;
        // Public discovery data does not use cookies or custom client headers.
        // Keeping these off makes the GET a simple cross-origin request, which
        // avoids unnecessary CORS preflights in Safari's standalone PWA mode.
        config.headers.delete("Content-Type");
        config.headers.delete("X-Carboo-Client");
        config.withCredentials = false;
        return config;
    }

    if (typeof window !== "undefined") {
        const token = window.localStorage.getItem("carboo.accessToken");
        if (token) config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const request = error.config;
        if (
            typeof window === "undefined" ||
            error.response?.status !== 401 ||
            !request ||
            request._carbooRetried ||
            isPublicDiscoveryRequest(request) ||
            /\/auth\/(login|register|refresh)/.test(request.url ?? "")
        )
            throw error;
        request._carbooRetried = true;
        if (!refreshRequest) {
            refreshRequest = axios
                .post(
                    `${baseURL}/auth/refresh`,
                    {},
                    {
                        withCredentials: true,
                        headers: {
                            "X-Carboo-Client": "web",
                            "X-CSRF-Token": window.localStorage.getItem("carboo.csrfToken") ?? "",
                        },
                    },
                )
                .then((response) => {
                    const { accessToken, csrfToken } = response.data.data;
                    window.localStorage.setItem("carboo.accessToken", accessToken);
                    window.localStorage.setItem("carboo.csrfToken", csrfToken);
                    return accessToken as string;
                })
                .catch(() => {
                    window.localStorage.removeItem("carboo.accessToken");
                    window.localStorage.removeItem("carboo.csrfToken");
                    notifyAuthChanged();
                    return null;
                })
                .finally(() => {
                    refreshRequest = null;
                });
        }
        const token = await refreshRequest;
        if (!token) throw error;
        request.headers.Authorization = `Bearer ${token}`;
        return api(request);
    },
);

export default api;
