import axios from "axios";

const baseURL = `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"}/api/v1`;
const api = axios.create({
    baseURL,
    withCredentials: true,
    headers: {
        "Content-Type": "application/json",
    },
});

let refreshRequest: Promise<string | null> | null = null;

api.interceptors.request.use((config) => {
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
