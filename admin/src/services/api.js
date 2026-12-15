
import axios from "axios";

// Backend API URL
const configuredApiUrl = import.meta.env.VITE_API_URL?.trim();
const isLocalApiUrl =
    /^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?(?:\/|$)/i.test(
        configuredApiUrl || ""
    );
const defaultApiUrl = import.meta.env.DEV
    ? "http://localhost:5000/api"
    : "https://shopora-api-g3bn.onrender.com/api";

export const API_URL =
    (configuredApiUrl && !(import.meta.env.PROD && isLocalApiUrl)
        ? configuredApiUrl
        : defaultApiUrl);

// Axios instance
const API = axios.create({
    baseURL: API_URL,
    withCredentials: true,
});

export default API;
