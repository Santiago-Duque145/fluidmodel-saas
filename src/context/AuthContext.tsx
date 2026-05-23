import React, { createContext, useContext, useReducer, useEffect, useCallback } from 'react';
import type { AuthState, User, LoginCredentials, RegisterCredentials } from '../types';
import { apiClient } from '../services/api';

// ─── Actions ──────────────────────────────────────────────────────────────────
type AuthAction =
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'LOGIN_SUCCESS'; payload: { user: User; token: string } }
  | { type: 'LOGOUT' };

// ─── Reducer (State pattern) ──────────────────────────────────────────────────
function authReducer(state: AuthState, action: AuthAction): AuthState {
  switch (action.type) {
    case 'SET_LOADING': return { ...state, isLoading: action.payload };
    case 'LOGIN_SUCCESS':
      return { user: action.payload.user, token: action.payload.token, isAuthenticated: true, isLoading: false };
    case 'LOGOUT':
      return { user: null, token: null, isAuthenticated: false, isLoading: false };
    default: return state;
  }
}

const initialState: AuthState = {
  user: null,
  token: localStorage.getItem('fm_token'),
  isAuthenticated: false,
  isLoading: true,
};

// ─── Context ──────────────────────────────────────────────────────────────────
interface AuthContextValue extends AuthState {
  login: (creds: LoginCredentials) => Promise<void>;
  register: (creds: RegisterCredentials) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

// ─── Provider ─────────────────────────────────────────────────────────────────
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(authReducer, initialState);

  // Rehydrate session from localStorage on mount
  useEffect(() => {
    const token = localStorage.getItem('fm_token');
    const userStr = localStorage.getItem('fm_user');
    if (token && userStr) {
      try {
        const user = JSON.parse(userStr) as User;
        dispatch({ type: 'LOGIN_SUCCESS', payload: { user, token } });
      } catch {
        dispatch({ type: 'LOGOUT' });
      }
    } else {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  }, []);

  const login = useCallback(async (creds: LoginCredentials) => {
    dispatch({ type: 'SET_LOADING', payload: true });
    const res = await apiClient.post<{ success: boolean; data: { user: User; token: string } }>(
      '/api/auth/login', creds
    );
    localStorage.setItem('fm_token', res.data.token);
    localStorage.setItem('fm_user', JSON.stringify(res.data.user));
    dispatch({ type: 'LOGIN_SUCCESS', payload: res.data });
  }, []);

  const register = useCallback(async (creds: RegisterCredentials) => {
    dispatch({ type: 'SET_LOADING', payload: true });
    const res = await apiClient.post<{ success: boolean; data: { user: User; token: string } }>(
      '/api/auth/register', creds
    );
    localStorage.setItem('fm_token', res.data.token);
    localStorage.setItem('fm_user', JSON.stringify(res.data.user));
    dispatch({ type: 'LOGIN_SUCCESS', payload: res.data });
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('fm_token');
    localStorage.removeItem('fm_user');
    dispatch({ type: 'LOGOUT' });
  }, []);

  return (
    <AuthContext.Provider value={{ ...state, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// ─── Hook ─────────────────────────────────────────────────────────────────────
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
