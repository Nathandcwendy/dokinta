/**
 * Global authentication context managing Bearer JWT persistence, `/auth/me` hydration,
 * and login/register/logout actions (ADR-016, ADR-018).
 */
import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { AUTH_TOKEN_STORAGE_KEY } from '../api/client';
import { authApi } from '../api/endpoints';
import { type AuthResult, type User } from '../types/api';
import { AuthContext } from './useAuth';

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem(AUTH_TOKEN_STORAGE_KEY),
  );
  const [user, setUser] = useState<User | null>(null);
  const [isHydrating, setIsHydrating] = useState<boolean>(Boolean(token));

  const persistSession = useCallback((result: AuthResult): User => {
    localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, result.token);
    setToken(result.token);
    setUser(result.user);
    return result.user;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    setToken(null);
    setUser(null);
    queryClient.clear();
  }, [queryClient]);

  const refreshUser = useCallback(async () => {
    const activeToken = localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
    if (!activeToken) {
      setUser(null);
      return;
    }
    try {
      const me = await authApi.getMe();
      setUser(me);
    } catch {
      logout();
    }
  }, [logout]);

  useEffect(() => {
    let cancelled = false;
    async function hydrate() {
      if (!token) {
        setIsHydrating(false);
        return;
      }
      setIsHydrating(true);
      try {
        const me = await authApi.getMe();
        if (!cancelled) {
          setUser(me);
        }
      } catch {
        if (!cancelled) {
          logout();
        }
      } finally {
        if (!cancelled) {
          setIsHydrating(false);
        }
      }
    }
    void hydrate();
    return () => {
      cancelled = true;
    };
  }, [token, logout]);

  const login = useCallback(
    async (email: string, password: string): Promise<User> => {
      const result = await authApi.login({ email, password });
      const hydrated = persistSession(result);
      queryClient.clear();
      return hydrated;
    },
    [persistSession, queryClient],
  );

  const register = useCallback(
    async (payload: {
      fullName: string;
      email: string;
      password: string;
      phone?: string;
      role: 'patient' | 'doctor';
    }): Promise<User> => {
      const result = await authApi.register(payload);
      const hydrated = persistSession(result);
      queryClient.clear();
      return hydrated;
    },
    [persistSession, queryClient],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isHydrating,
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
