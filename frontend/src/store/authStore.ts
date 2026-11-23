import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User } from '@/types';
import { fetchCurrentUser, loginApi, registerApi, logoutApi } from '@/services/auth';
import type { LoginPayload, RegisterPayload } from '@/services/auth';

interface AuthStore {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isInitialized: boolean;

  // Actions
  login: (payload: LoginPayload, rememberMe?: boolean) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
  restoreSession: () => Promise<void>;
  setAuth: (user: User, token: string, rememberMe?: boolean) => void;
  clearAuth: () => void;
}

function storeToken(token: string, rememberMe: boolean) {
  localStorage.removeItem('flowmind_token');
  sessionStorage.removeItem('flowmind_token');
  if (rememberMe) {
    localStorage.setItem('flowmind_token', token);
  } else {
    sessionStorage.setItem('flowmind_token', token);
  }
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
      isInitialized: false,

      setAuth: (user, token, rememberMe = true) => {
        storeToken(token, rememberMe);
        set({ user, token, isAuthenticated: true, isLoading: false });
      },

      clearAuth: () => {
        localStorage.removeItem('flowmind_token');
        sessionStorage.removeItem('flowmind_token');
        set({ user: null, token: null, isAuthenticated: false, isLoading: false });
      },

      login: async (payload, rememberMe = true) => {
        set({ isLoading: true });
        try {
          const data = await loginApi(payload);
          const user: User = {
            id: data.user.id,
            name: data.user.name,
            email: data.user.email,
            role: data.user.role,
            avatarUrl: data.user.avatarUrl ?? undefined,
            createdAt: data.user.createdAt,
            updatedAt: data.user.updatedAt,
          };
          get().setAuth(user, data.token, rememberMe);
        } catch (error) {
          set({ isLoading: false });
          throw error;
        }
      },

      register: async (payload) => {
        set({ isLoading: true });
        try {
          const data = await registerApi(payload);
          const user: User = {
            id: data.user.id,
            name: data.user.name,
            email: data.user.email,
            role: data.user.role,
            avatarUrl: data.user.avatarUrl ?? undefined,
            createdAt: data.user.createdAt,
            updatedAt: data.user.updatedAt,
          };
          get().setAuth(user, data.token);
        } catch (error) {
          set({ isLoading: false });
          throw error;
        }
      },

      logout: async () => {
        await logoutApi();
        get().clearAuth();
      },

      restoreSession: async () => {
        const token =
          localStorage.getItem('flowmind_token') ||
          sessionStorage.getItem('flowmind_token');
        if (!token) {
          set({ isInitialized: true });
          return;
        }
        try {
          set({ isLoading: true });
          const user = await fetchCurrentUser();
          set({ user, token, isAuthenticated: true, isLoading: false, isInitialized: true });
        } catch {
          get().clearAuth();
          set({ isInitialized: true });
        }
      },
    }),
    {
      name: 'flowmind-auth',
      partialize: () => ({}),
    },
  ),
);
