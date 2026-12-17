/**
 * Shared AuthContext object & hook separated from `AuthProvider` for React Fast Refresh cleanliness.
 */
import { createContext, useContext } from 'react';
import { type User } from '../types/api';

export interface AuthContextValue {
  user: User | null;
  token: string | null;
  isHydrating: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: {
    fullName: string;
    email: string;
    password: string;
    phone?: string;
    role: 'patient' | 'doctor';
  }) => Promise<User>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
