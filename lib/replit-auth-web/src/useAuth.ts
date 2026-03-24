import { useState, useEffect } from "react";

export interface AuthUser {
  id: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  profileImageUrl: string | null;
}

interface AuthState {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
}

export function useAuth(): AuthState & { login: () => void; logout: () => void } {
  const [state, setState] = useState<AuthState>({
    user: null,
    isLoading: true,
    isAuthenticated: false,
  });

  useEffect(() => {
    const baseUrl = import.meta.env.BASE_URL ?? "/";
    fetch("/api/auth/user", { credentials: "include" })
      .then((res) => res.json())
      .then((data: { user: AuthUser | null }) => {
        setState({
          user: data.user,
          isLoading: false,
          isAuthenticated: data.user !== null,
        });
      })
      .catch(() => {
        setState({ user: null, isLoading: false, isAuthenticated: false });
      });
  }, []);

  function login() {
    const baseUrl = import.meta.env.BASE_URL ?? "/";
    window.location.href = `/api/login?returnTo=${encodeURIComponent(baseUrl)}`;
  }

  function logout() {
    window.location.href = "/api/logout";
  }

  return { ...state, login, logout };
}
