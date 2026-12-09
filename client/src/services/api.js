import axios from "axios";
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5001";
const api = axios.create({ baseURL: API_URL });
// Static files (attachments) are served by the backend itself, so the origin
// of VITE_API_URL without the trailing "/api".
export const STATIC_URL = API_URL.replace(/\/api$/, "");
// Cached profile (NOT a credential) so the app can restore the shell on
// reopen while /auth/me revalidates. Cleared together with the token.
export const USER_CACHE_KEY = "nexaresolve-user";
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
api.interceptors.response.use(
  (r) => r,
  (err) => {
    // Only a definitive 401 (missing/invalid/expired token) drops the session.
    // Network errors, timeouts and 5xx have no response here and must NOT
    // clear the token — otherwise a transient failure logs the user out.
    if (err?.response?.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem(USER_CACHE_KEY);
      if (!window.location.pathname.startsWith(import.meta.env.BASE_URL + "login")) window.location.href = import.meta.env.BASE_URL + "login";
    }
    return Promise.reject(err);
  }
);
export default api;
