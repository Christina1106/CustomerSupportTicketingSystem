// src/api/api.js
import axios from "axios";

/**
 * Make sure this URL matches your backend (use the port your backend is running on).
 * If you set VITE_API_BASE in your env, import.meta.env.VITE_API_BASE will be used.
 * Example: VITE_API_BASE="https://localhost:7068/api"
 */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE || "https://localhost:7068/api",
  headers: { "Content-Type": "application/json" },
  // do not set withCredentials unless you intentionally use cookies
});

// Always attach the bearer token in a safe way
api.interceptors.request.use(
  (config) => {
    try {
      const token = localStorage.getItem("token");
      if (token) {
        config.headers = config.headers || {};
        config.headers["Authorization"] = `Bearer ${token}`;
        // debug line (optional) - remove after you confirm it works
        // console.debug("API: attach token to", config.url);
      }
    } catch (e) {
      console.warn("api interceptor error", e);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export default api;
