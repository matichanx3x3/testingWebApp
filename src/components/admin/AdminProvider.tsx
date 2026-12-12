'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  clearStoredGitHubToken,
  createContentStore,
  getStoredGitHubToken,
  type ContentStore,
} from '@/lib/store';
import { DEFAULT_MOTION_CONFIG } from '@/lib/schema/types';
import { MotionProvider } from '@/design-system/motion/MotionProvider';
import { withBasePath } from '@/modules/utils/safe-url';

export type AuthState = 'checking' | 'authenticated' | 'unauthenticated';

export interface ToastInput {
  message: string;
  tone?: 'neutral' | 'error';
  undoLabel?: string;
  onUndo?: () => void;
}

export interface ToastItem extends ToastInput {
  id: string;
}

interface AdminContextValue {
  store: ContentStore;
  mode: 'server' | 'github';
  authState: AuthState;
  markAuthenticated: () => void;
  logout: () => Promise<void>;
  toasts: ToastItem[];
  pushToast: (toast: ToastInput) => void;
  dismissToast: (id: string) => void;
  pauseToasts: (paused: boolean) => void;
}

const AdminContext = createContext<AdminContextValue | null>(null);

export function AdminProvider({
  store: injectedStore,
  initialAuthenticated,
  children,
}: {
  store?: ContentStore;
  initialAuthenticated?: boolean;
  children: React.ReactNode;
}) {
  const store = useMemo(() => injectedStore ?? createContentStore(), [injectedStore]);
  const [authState, setAuthState] = useState<AuthState>(() => {
    if (initialAuthenticated === true) return 'authenticated';
    if (initialAuthenticated === false) return 'unauthenticated';
    return 'checking';
  });
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const pausedRef = useRef(false);
  const timersRef = useRef<Map<string, number>>(new Map());

  useEffect(() => {
    if (initialAuthenticated !== undefined) return;
    let active = true;

    async function checkAuth() {
      if (store.mode === 'github') {
        const hasToken = Boolean(getStoredGitHubToken());
        if (active) setAuthState(hasToken ? 'authenticated' : 'unauthenticated');
        return;
      }
      try {
        const res = await fetch(withBasePath('/api/auth/me'), { credentials: 'same-origin' });
        if (active) setAuthState(res.ok ? 'authenticated' : 'unauthenticated');
      } catch {
        if (active) setAuthState('unauthenticated');
      }
    }

    checkAuth();
    return () => {
      active = false;
    };
  }, [initialAuthenticated, store]);

  const dismissToast = useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const scheduleDismiss = useCallback(
    (id: string) => {
      const existing = timersRef.current.get(id);
      if (existing) window.clearTimeout(existing);
      const timer = window.setTimeout(() => {
        if (!pausedRef.current) {
          dismissToast(id);
        }
      }, 6000);
      timersRef.current.set(id, timer);
    },
    [dismissToast]
  );

  const pushToast = useCallback(
    (toast: ToastInput) => {
      const id =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [{ ...toast, id }, ...prev].slice(0, 3));
      scheduleDismiss(id);
    },
    [scheduleDismiss]
  );

  const pauseToasts = useCallback(
    (paused: boolean) => {
      pausedRef.current = paused;
      if (!paused) {
        for (const t of toasts) {
          scheduleDismiss(t.id);
        }
      }
    },
    [toasts, scheduleDismiss]
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const timer of timers.values()) {
        window.clearTimeout(timer);
      }
      timers.clear();
    };
  }, []);

  const markAuthenticated = useCallback(() => {
    setAuthState('authenticated');
  }, []);

  const logout = useCallback(async () => {
    if (store.mode === 'github') {
      clearStoredGitHubToken();
    } else {
      try {
        await fetch(withBasePath('/api/auth/logout'), { method: 'POST', credentials: 'same-origin' });
      } catch {
        // continuar cierre local
      }
    }
    setAuthState('unauthenticated');
  }, [store.mode]);

  const value = useMemo<AdminContextValue>(
    () => ({
      store,
      mode: store.mode,
      authState,
      markAuthenticated,
      logout,
      toasts,
      pushToast,
      dismissToast,
      pauseToasts,
    }),
    [store, authState, markAuthenticated, logout, toasts, pushToast, dismissToast, pauseToasts]
  );

  return (
    <MotionProvider config={{ ...DEFAULT_MOTION_CONFIG, pace: 'snappy' }}>
      <AdminContext.Provider value={value}>{children}</AdminContext.Provider>
    </MotionProvider>
  );
}

export function useAdmin(): AdminContextValue {
  const ctx = useContext(AdminContext);
  if (!ctx) {
    throw new Error('useAdmin debe usarse dentro de AdminProvider');
  }
  return ctx;
}
