import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  fetchMe,
  login as apiLogin,
  logout as apiLogout,
  registerStudent as apiRegister,
  type AuthUser,
  type LoginInput,
  type RegisterStudentInput,
} from '../lib/api';
import { AuthContext, type AuthContextValue, type AuthStatus } from './auth-context';
import { clearStoredToken, getStoredToken, storeToken } from './token-storage';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [status, setStatus] = useState<AuthStatus>(() =>
    getStoredToken() === null ? 'anonymous' : 'loading',
  );

  useEffect(() => {
    const token = getStoredToken();
    if (token === null) {
      return;
    }

    let cancelled = false;

    fetchMe(token)
      .then((me) => {
        if (!cancelled) {
          setUser(me);
          setStatus('authenticated');
        }
      })
      .catch(() => {
        if (!cancelled) {
          clearStoredToken();
          setStatus('anonymous');
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (input: LoginInput): Promise<AuthUser> => {
    const result = await apiLogin(input);
    storeToken(result.token);
    setUser(result.user);
    setStatus('authenticated');
    return result.user;
  }, []);

  const registerStudent = useCallback(async (input: RegisterStudentInput): Promise<AuthUser> => {
    const result = await apiRegister(input);
    storeToken(result.token);
    setUser(result.user);
    setStatus('authenticated');
    return result.user;
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    try {
      await apiLogout();
    } catch {
      // Signing out must work even if the server is unreachable: the token is stateless.
    }
    clearStoredToken();
    setUser(null);
    setStatus('anonymous');
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, status, login, registerStudent, logout }),
    [user, status, login, registerStudent, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
