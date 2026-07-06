import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { AuthContext, type AuthUser } from "./context";
import { apiFetch } from "../lib/api";

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  // Silent session check on mount — /auth/me never 401s, it just says
  // whether this browser already holds a valid session cookie.
  useEffect(() => {
    apiFetch("/api/auth/me")
      .then((res) => res.json())
      .then((data: { user: AuthUser | null }) => setUser(data.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  const authenticate = useCallback(
    async (path: string, email: string, password: string): Promise<AuthUser> => {
      const res = await apiFetch(path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error ?? data?.message ?? "Something went wrong");
      }
      setUser(data.user);
      return data.user;
    },
    []
  );

  const login = useCallback(
    (email: string, password: string) => authenticate("/api/auth/login", email, password),
    [authenticate]
  );

  const signup = useCallback(
    (email: string, password: string) => authenticate("/api/auth/signup", email, password),
    [authenticate]
  );

  const logout = useCallback(async () => {
    await apiFetch("/api/auth/logout", { method: "POST" });
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, signup, logout }),
    [user, loading, login, signup, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
