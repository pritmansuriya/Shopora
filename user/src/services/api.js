import axios from "axios";

export const API_URL =
    import.meta.env.VITE_API_URL ||
    (import.meta.env.DEV
        ? "http://localhost:5000/api"
        : "https://shopora-api-g3bn.onrender.com/api");

export const SERVER_URL = API_URL.replace(/\/api\/?$/, "");

const api = axios.create({
    baseURL: API_URL,
    withCredentials: true,
    headers: {
        "Content-Type": "application/json",
    },
});

// Convert backend image paths into usable URLs
export const getImageUrl = (imagePath) => {
    if (!imagePath) return "";

    if (/^https?:\/\//i.test(imagePath)) {
        return imagePath;
    }

    return `${SERVER_URL}${imagePath.startsWith("/") ? "" : "/"}${imagePath}`;
};

export default api;