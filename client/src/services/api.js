import axios from "axios";

export const TOKEN_KEY = "token";

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  headers: { "Content-Type": "application/json" },
});

API.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// An expired or invalid token on a protected call signs the user out.
API.interceptors.response.use(
  (res) => res,
  (error) => {
    const isAuthCall = error.config?.url?.startsWith("/auth/login") ||
      error.config?.url?.startsWith("/auth/register");
    if (error.response?.status === 401 && !isAuthCall) {
      localStorage.removeItem(TOKEN_KEY);
      window.dispatchEvent(new Event("auth:logout"));
    }
    return Promise.reject(error);
  }
);

/** Readable message from an API error (first field error if present). */
export const errorMessage = (error, fallback = "Something went wrong") =>
  error.response?.data?.errors?.[0]
    ? `${error.response.data.errors[0].field}: ${error.response.data.errors[0].message}`
    : error.response?.data?.message || (error.request ? "Cannot reach the server" : fallback);

export default API;
