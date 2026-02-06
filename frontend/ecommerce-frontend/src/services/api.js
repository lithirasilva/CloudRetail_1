import axios from "axios";
import { getSession } from "./cognito";

const API_BASE = process.env.REACT_APP_API_URL || "";

export const api = axios.create({
  baseURL: API_BASE,
  headers: { "Content-Type": "application/json" },
  timeout: 15000,
});

const TOKEN_KEY = "cloudretail_token";

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (err) => Promise.reject(err)
);

api.interceptors.response.use(
  (response) => response,
  async (err) => {
    const original = err.config;

    // Handle 401 Unauthorized - try to refresh token
    if (err.response?.status === 401 && !original._retry) {
      original._retry = true;
      try {
        const session = await getSession();
        if (session?.idToken) {
          localStorage.setItem(TOKEN_KEY, session.idToken);
          original.headers.Authorization = `Bearer ${session.idToken}`;
          return api(original);
        }
      } catch (refreshErr) {
        console.warn("Token refresh failed:", refreshErr);
      }
      localStorage.removeItem(TOKEN_KEY);
      window.location.href = "/login";
    }

    // Handle 403 Forbidden - admin access required
    if (err.response?.status === 403) {
      console.error("Access forbidden:", err.response?.data?.message || "Admin access required");
    }

    return Promise.reject(err);
  }
);

export function setAuthToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}
