import axios from "axios";

const defaultBaseUrl = import.meta.env.DEV
    ? "http://localhost:5000/api"
    : "https://server-tau-black.vercel.app/api";

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || defaultBaseUrl,
    timeout: 15000,
});

api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem("token");
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            const path = window.location.pathname;
            if (path !== "/login" && path !== "/register" && !path.startsWith("/status/")) {
                localStorage.removeItem("token");
                localStorage.removeItem("user");
            }
        }
        return Promise.reject(error);
    }
);

export const getFriendlyApiError = (err, fallback = "Something went wrong. Please try again.") => {
    if (err.response?.data?.message) {
        return err.response.data.message;
    }
    if (err.code === "ECONNABORTED" || err.message?.includes("timeout")) {
        return "The API server timed out. It may be starting up or currently unavailable.";
    }
    if (!err.response) {
        return "Unable to reach the Monitor X API server. Please check backend connectivity and try again.";
    }
    if (err.response.status >= 500) {
        return `Server error (${err.response.status}). Please verify backend environment variables (MONGO_URI, JWT_SECRET).`;
    }
    return fallback;
};

export const checkApiHealth = async () => {
    try {
        const response = await api.get("/health", { timeout: 6000 });
        return { ok: true, data: response.data };
    } catch (err) {
        return {
            ok: false,
            status: err.response?.status || 0,
            message: err.response?.data?.database
                ? `Database ${err.response.data.database}`
                : "API offline",
            data: err.response?.data || null,
        };
    }
};

export default api;
