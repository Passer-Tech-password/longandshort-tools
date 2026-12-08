'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { createAuthService, describeAuthError, type AuthService, type AuthUser, type RegisterInput } from '@/services/auth';

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  /** 'firebase' when a real backend is configured, otherwise 'demo'. */
  mode: 'firebase' | 'demo';
  register: (input: RegisterInput) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  sendVerificationEmail: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  updateDisplayName: (name: string) => Promise<void>;
  updatePhotoURL: (url: string) => Promise<void>;
  changePassword: (current: string, next: string) => Promise<void>;
  deleteAccount: () => Promise<void>;
  getIdToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const service: AuthService = useMemo(() => createAuthService(), []);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = service.onAuthStateChanged((u) => {
      setUser(u);
      setLoading(false);
    });
    return unsub;
  }, [service]);

  const register = useCallback(
    async (input: RegisterInput) => {
      const u = await service.register(input);
      setUser(u);
    },
    [service]
  );

  const login = useCallback(
    async (email: string, password: string) => {
      const u = await service.login(email, password);
      setUser(u);
    },
    [service]
  );

  const logout = useCallback(async () => {
    await service.logout();
    setUser(null);
  }, [service]);

  const value: AuthContextValue = useMemo(
    () => ({
      user,
      loading,
      mode: service.mode,
      register,
      login,
      logout,
      sendVerificationEmail: async () => {
        await service.sendVerificationEmail();
      },
      sendPasswordReset: async (email: string) => {
        await service.sendPasswordReset(email);
      },
      updateDisplayName: async (name: string) => {
        await service.updateDisplayName(name);
      },
      updatePhotoURL: async (url: string) => {
        await service.updatePhotoURL(url);
      },
      changePassword: async (current: string, next: string) => {
        await service.changePassword(current, next);
      },
      deleteAccount: async () => {
        await service.deleteAccount();
      },
      getIdToken: () => service.getIdToken(),
    }),
    [user, loading, service, register, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>.');
  return ctx;
}

export { describeAuthError };
