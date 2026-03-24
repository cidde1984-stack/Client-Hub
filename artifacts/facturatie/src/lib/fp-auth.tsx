import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from "react";
import { reloadStore } from "@/lib/mock-data";

export interface FpUser {
  id: number;
  email: string;
  role: "admin" | "planning_only";
}

interface FpAuthContextType {
  user: FpUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const FpAuthContext = createContext<FpAuthContextType | null>(null);

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");
const API = "/api";

export function FpAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<FpUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API}/fp/auth/me`, { credentials: "include" })
      .then(r => r.ok ? r.json() : null)
      .then(data => setUser(data ?? null))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await fetch(`${API}/fp/auth/login`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: "Inloggen mislukt" }));
      throw new Error(err.error ?? "Inloggen mislukt");
    }
    const data = await res.json();
    setUser(data);
    await reloadStore();
  }, []);

  const logout = useCallback(async () => {
    await fetch(`${API}/fp/auth/logout`, { method: "POST", credentials: "include" });
    setUser(null);
  }, []);

  return (
    <FpAuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </FpAuthContext.Provider>
  );
}

export function useFpAuth() {
  const ctx = useContext(FpAuthContext);
  if (!ctx) throw new Error("useFpAuth must be used within FpAuthProvider");
  return ctx;
}

export function useIsAdmin() {
  const { user } = useFpAuth();
  return user?.role === "admin";
}
