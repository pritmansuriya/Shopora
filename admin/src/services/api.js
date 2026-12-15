
import axios from "axios";

// =====================================
// BACKEND API URL
// =====================================

const configuredApiUrl = import.meta.env.VITE_API_URL?.trim();

const isLocalApiUrl =
  /^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?(?:\/|$)/i.test(
    configuredApiUrl || ""
  );

const defaultApiUrl = import.meta.env.DEV
  ? "http://localhost:5000/api"
  : "https://shopora-api-g3bn.onrender.com/api";

export const API_URL =
  configuredApiUrl && !(import.meta.env.PROD && isLocalApiUrl)
    ? configuredApiUrl.replace(/\/+$/, "")
    : defaultApiUrl;

export const SERVER_URL = API_URL.replace(/\/api\/?$/, "");

// =====================================
// AXIOS INSTANCE
// =====================================

const API = axios.create({
  baseURL: API_URL,
  withCredentials: true,
});

// =====================================
// IMAGE URL HELPER
// =====================================

export const getImageUrl = (imagePath) => {
  if (!imagePath) return "";

  if (
    imagePath.startsWith("http://") ||
    imagePath.startsWith("https://") ||
    imagePath.startsWith("data:")
  ) {
    return imagePath;
  }

  return `${SERVER_URL}/${imagePath.replace(/^\/+/, "")}`;
};

export default API;
