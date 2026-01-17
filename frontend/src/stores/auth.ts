/**
 * Authentication store for user session management.
 */

import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';

interface User {
  id: string;
  email: string;
  displayName: string;
  avatarUrl: string | null;
}

interface AuthSession {
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
}

interface AuthState {
  // State
  user: User | null;
  session: AuthSession | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;

  // Actions
  setUser: (user: User | null) => void;
  setSession: (session: AuthSession | null) => void;
  setLoading: (isLoading: boolean) => void;
  setError: (error: string | null) => void;
  login: (user: User, session: AuthSession) => void;
  logout: () => void;
  updateUser: (updates: Partial<User>) => void;
  refreshSession: (newSession: AuthSession) => void;
  clearError: () => void;
}

const initialState = {
  user: null,
  session: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,
};

export const useAuthStore = create<AuthState>()(
  devtools(
    persist(
      (set, get) => ({
        ...initialState,

        setUser: user =>
          set(
            { user, isAuthenticated: user !== null },
            false,
            'auth/setUser'
          ),

        setSession: session =>
          set({ session }, false, 'auth/setSession'),

        setLoading: isLoading =>
          set({ isLoading }, false, 'auth/setLoading'),

        setError: error =>
          set({ error }, false, 'auth/setError'),

        login: (user, session) =>
          set(
            {
              user,
              session,
              isAuthenticated: true,
              isLoading: false,
              error: null,
            },
            false,
            'auth/login'
          ),

        logout: () =>
          set(
            {
              ...initialState,
            },
            false,
            'auth/logout'
          ),

        updateUser: updates =>
          set(
            state => ({
              user: state.user ? { ...state.user, ...updates } : null,
            }),
            false,
            'auth/updateUser'
          ),

        refreshSession: newSession =>
          set({ session: newSession }, false, 'auth/refreshSession'),

        clearError: () =>
          set({ error: null }, false, 'auth/clearError'),
      }),
      {
        name: 'tacwrite-auth',
        partialize: state => ({
          user: state.user,
          session: state.session,
          isAuthenticated: state.isAuthenticated,
        }),
      }
    ),
    { name: 'AuthStore' }
  )
);

// Selectors
export const selectUser = (state: AuthState) => state.user;
export const selectSession = (state: AuthState) => state.session;
export const selectIsAuthenticated = (state: AuthState) => state.isAuthenticated;
export const selectIsLoading = (state: AuthState) => state.isLoading;
export const selectAuthError = (state: AuthState) => state.error;

// Token helper
export const getAccessToken = () => {
  const session = useAuthStore.getState().session;
  if (!session) return null;
  
  // Check if token is expired
  const expiresAt = new Date(session.expiresAt);
  if (expiresAt < new Date()) {
    return null;
  }
  
  return session.accessToken;
};
