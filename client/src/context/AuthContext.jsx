import { createContext, useContext, useEffect, useMemo, useState } from "react";
import api, { USER_CACHE_KEY } from "../services/api";

const AuthContext = createContext(null);

function readCachedUser() {
  try {
    if (!localStorage.getItem("token")) return null;
    const raw = localStorage.getItem(USER_CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function cacheUser(user) {
  if (user) localStorage.setItem(USER_CACHE_KEY, JSON.stringify(user));
}

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function AuthProvider({ children }) {
  // Restore cached profile synchronously so reopening the app (or an offline
  // PWA launch) doesn't bounce to /login while /auth/me revalidates.
  const [user, setUser] = useState(readCachedUser);
  const [loading, setLoading] = useState(() => !readCachedUser());

  const clearSession = () => {
    localStorage.removeItem("token");
    localStorage.removeItem(USER_CACHE_KEY);
    setUser(null);
  };

  const loadMe = async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      localStorage.removeItem(USER_CACHE_KEY);
      setUser(null);
      return null;
    }
    // Retry transient failures (network error, timeout, 5xx, server waking
    // up): keep the token and the cached user. Only a definitive 401 from
    // /auth/me (expired/invalid token, disabled/deleted account) drops the
    // session. /auth/me never returns 403 — 403 means "authenticated but
    // forbidden for that resource", so it must not clear the session either.
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const r = await api.get("/auth/me");
        cacheUser(r.data.user);
        setUser(r.data.user);
        return r.data.user;
      } catch (err) {
        if (err?.response?.status === 401) {
          clearSession();
          return null;
        }
        if (attempt < 2) {
          await delay(attempt === 0 ? 1000 : 2500);
          continue;
        }
        // Still unreachable: keep token + cached profile for the next load.
        const cached = readCachedUser();
        if (cached) setUser(cached);
        return cached;
      }
    }
    return null;
  };

  useEffect(() => {
    let cancelled = false;
    loadMe().then(() => {
      if (!cancelled) setLoading(false);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = async (email, password) => {
    const r = await api.post("/auth/login", { email, password });
    localStorage.setItem("token", r.data.token);
    cacheUser(r.data.user);
    setUser(r.data.user);
    return r.data.user;
  };

  const register = async (name, email, password) => {
    const r = await api.post("/auth/register", { name, email, password });
    localStorage.setItem("token", r.data.token);
    cacheUser(r.data.user);
    setUser(r.data.user);
    return r.data.user;
  };

  const logout = () => {
    clearSession();
  };

  const refresh = async () => {
    const u = await loadMe();
    if (u) setUser(u);
    return u;
  };

  const value = useMemo(
    () => ({ user, loading, login, register, logout, refresh }),
    // `loading` must be a dependency: without it the memoized value keeps
    // `loading: true` forever when only loading flips (e.g. no-token visit
    // to a protected route never re-renders the context consumer).
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [user, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

// Where an authenticated user should land after sign-in, per role.
export function homePathFor(user) {
  const role = user?.role;
  if (role === "admin") return "/admin";
  if (role === "agent") return "/agent";
  return "/dashboard";
}
