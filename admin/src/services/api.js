
import axios from "axios";

// Backend API URL
export const API_URL =
    import.meta.env.VITE_API_URL ||
    (import.meta.env.DEV
        ? "http://localhost:5000/api"
        : "https://shopora-api-g3bn.onrender.com/api");

// Axios instance
const API = axios.create({
    baseURL: API_URL,
    withCredentials: true,
    headers: {
        "Content-Type": "application/json",
    },
});

export default API;
