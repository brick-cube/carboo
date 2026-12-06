import axios, { type AxiosError, type InternalAxiosRequestConfig } from "axios";
import { getApiErrorMessage } from "./error-message";

const baseURL = `${import.meta.env.VITE_API_URL}/api/v1`;

const api = axios.create({
    baseURL,
    withCredentials: true,
    headers: {
        "Content-Type": "application/json",
        "X-Carboo-Client": "admin",
    },
});

const refreshClient = axios.create({
    baseURL,
    withCredentials: true,
    headers: { "X-Carboo-Client": "admin" },
});
let refreshPromise: Promise<string> | null = null;

function isAuthEndpoint(url?: string) {
    return Boolean(url && /\/auth\/(admin\/login|login|register|refresh|logout)$/.test(url));
}

export async function refreshAccessToken() {
    if (!refreshPromise) {
        refreshPromise = (async () => {
            const csrfToken = localStorage.getItem("carboo_csrf_token");
            if (!csrfToken) throw new Error("Your session has expired. Please log in again.");
            const response = await refreshClient.post(
                "/auth/refresh",
                {},
                {
                    headers: { "X-CSRF-Token": csrfToken },
                },
            );
            const data = response.data?.data ?? response.data;
            const accessToken = data?.accessToken;
            if (!accessToken)
                throw new Error("The session refresh response did not contain an access token.");
            sessionStorage.setItem("carboo_access_token", accessToken);
            if (data?.csrfToken) localStorage.setItem("carboo_csrf_token", data.csrfToken);
            return accessToken as string;
        })()
            .catch((error) => {
                sessionStorage.removeItem("carboo_access_token");
                localStorage.removeItem("carboo_csrf_token");
                window.dispatchEvent(new Event("carboo:session-expired"));
                throw error;
            })
            .finally(() => {
                refreshPromise = null;
            });
    }
    return refreshPromise;
}

api.interceptors.request.use((config) => {
    const token = sessionStorage.getItem("carboo_access_token");

    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }

    if (config.url && /\/auth\/(refresh|logout)$/.test(config.url)) {
        const csrfToken = localStorage.getItem("carboo_csrf_token");
        if (csrfToken) config.headers["X-CSRF-Token"] = csrfToken;
    }

    return config;
});

api.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
        if (error.response) {
            error.message = getApiErrorMessage(error, error.message);
        }
        const request = error.config as
            (InternalAxiosRequestConfig & { _carbooRetried?: boolean }) | undefined;
        if (
            error.response?.status !== 401 ||
            !request ||
            request._carbooRetried ||
            isAuthEndpoint(request.url)
        ) {
            return Promise.reject(error);
        }
        request._carbooRetried = true;
        try {
            const accessToken = await refreshAccessToken();
            request.headers.Authorization = `Bearer ${accessToken}`;
            return api(request);
        } catch (refreshError) {
            return Promise.reject(refreshError);
        }
    },
);

export default api;
