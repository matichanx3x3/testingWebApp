'use client';

import React, { useState } from 'react';
import { usePathname } from 'next/navigation';
import {
  ExternalLink,
  FileText,
  Images,
  LogOut,
  Menu,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useAdmin } from './AdminProvider';
import { AdminLoginView } from './AdminLoginView';
import { withBasePath } from '@/modules/utils/safe-url';

const NAV_ITEMS = [
  { href: '/admin', label: 'Páginas', Icon: FileText },
  { href: '/admin/media', label: 'Medios', Icon: Images },
  { href: '/admin/settings', label: 'Diseño y ajustes', Icon: SlidersHorizontal },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const { authState, mode, logout, toasts, dismissToast, pauseToasts } = useAdmin();
  const pathname = usePathname() || '/admin';
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  if (authState === 'checking') {
    return (
      <div className="wh-admin-shell flex min-h-screen">
        <div
          className="hidden w-60 shrink-0 p-4 md:block"
          style={{ borderRight: '1px solid var(--wh-border)' }}
        >
          <div
            className="h-6 w-28 animate-pulse"
            style={{
              backgroundColor: 'var(--wh-surface-raised)',
              borderRadius: 'var(--wh-radius-control)',
            }}
          />
        </div>
        <div className="flex-1 p-8">
          <div
            className="h-8 w-48 animate-pulse"
            style={{
              backgroundColor: 'var(--wh-surface-raised)',
              borderRadius: 'var(--wh-radius-control)',
            }}
          />
          <div
            className="mt-6 h-40 w-full animate-pulse"
            style={{
              backgroundColor: 'var(--wh-surface)',
              borderRadius: 'var(--wh-radius-card)',
            }}
          />
        </div>
      </div>
    );
  }

  if (authState === 'unauthenticated') {
    return <AdminLoginView />;
  }

  function isActive(href: string): boolean {
    if (href === '/admin') {
      return pathname === '/admin' || pathname.startsWith('/admin/editor');
    }
    return pathname.startsWith(href);
  }

  const navContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="flex items-center justify-between px-2 py-2">
          <div>
            <a
              href={withBasePath('/admin')}
              className="text-sm font-medium tracking-tight"
              style={{ color: 'var(--wh-text-primary)' }}
            >
              WebAppHub
            </a>
            <div
              className="mt-0.5 text-xs"
              style={{ fontFamily: 'var(--wh-font-mono)', color: 'var(--wh-text-muted)' }}
            >
              {mode === 'github' ? 'GitHub Pages' : 'Servidor'}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Cerrar navegación"
            className="wh-target inline-flex items-center justify-center md:hidden"
            style={{ color: 'var(--wh-text-secondary)' }}
          >
            <X size={18} strokeWidth={1.5} />
          </button>
        </div>

        <nav aria-label="Navegación del panel" className="mt-6 flex flex-col gap-1">
          {NAV_ITEMS.map(({ href, label, Icon }) => {
            const active = isActive(href);
            return (
              <a
                key={href}
                href={withBasePath(href)}
                onClick={() => setMobileNavOpen(false)}
                className="wh-target flex items-center gap-2.5 px-3 text-sm transition-colors"
                style={{
                  backgroundColor: active ? 'var(--wh-surface-raised)' : 'transparent',
                  border: active ? '1px solid var(--wh-border)' : '1px solid transparent',
                  borderRadius: 'var(--wh-radius-control)',
                  color: active ? 'var(--wh-text-primary)' : 'var(--wh-text-secondary)',
                }}
              >
                <Icon size={16} strokeWidth={1.5} />
                <span>{label}</span>
              </a>
            );
          })}

          <a
            href={withBasePath('/')}
            target="_blank"
            rel="noopener noreferrer"
            className="wh-target mt-2 flex items-center gap-2.5 px-3 text-sm transition-colors"
            style={{
              borderRadius: 'var(--wh-radius-control)',
              color: 'var(--wh-text-secondary)',
            }}
          >
            <ExternalLink size={16} strokeWidth={1.5} />
            <span>Ver sitio</span>
          </a>
        </nav>
      </div>

      <button
        type="button"
        onClick={logout}
        className="wh-target flex items-center gap-2.5 px-3 text-sm transition-colors hover:opacity-80"
        style={{
          borderRadius: 'var(--wh-radius-control)',
          color: 'var(--wh-text-muted)',
        }}
      >
        <LogOut size={16} strokeWidth={1.5} />
        <span>Cerrar sesión</span>
      </button>
    </div>
  );

  return (
    <div className="wh-admin-shell flex min-h-screen flex-col md:flex-row">
      {/* Barra móvil */}
      <header
        className="flex items-center justify-between px-4 py-2 md:hidden"
        style={{
          backgroundColor: 'var(--wh-surface)',
          borderBottom: '1px solid var(--wh-border)',
        }}
      >
        <a href={withBasePath('/admin')} className="text-sm font-medium" style={{ color: 'var(--wh-text-primary)' }}>
          WebAppHub
        </a>
        <button
          type="button"
          onClick={() => setMobileNavOpen((v) => !v)}
          aria-expanded={mobileNavOpen}
          aria-label="Abrir navegación"
          className="wh-target inline-flex items-center justify-center"
          style={{ color: 'var(--wh-text-primary)' }}
        >
          <Menu size={18} strokeWidth={1.5} />
        </button>
      </header>

      {mobileNavOpen ? (
        <div
          className="md:hidden"
          style={{
            backgroundColor: 'var(--wh-surface)',
            borderBottom: '1px solid var(--wh-border)',
          }}
        >
          {navContent}
        </div>
      ) : null}

      {/* Sidebar escritorio 240px */}
      <aside
        className="hidden w-60 shrink-0 md:block"
        style={{
          backgroundColor: 'var(--wh-surface)',
          borderRight: '1px solid var(--wh-border)',
        }}
      >
        <div className="sticky top-0 h-screen">{navContent}</div>
      </aside>

      {/* Contenido */}
      <div className="min-w-0 flex-1">{children}</div>

      {/* Pila de Toasts / Undo (máx 3) */}
      <div
        aria-live="polite"
        onMouseEnter={() => pauseToasts(true)}
        onMouseLeave={() => pauseToasts(false)}
        className="fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="flex items-center justify-between gap-3 px-4 py-3 text-sm shadow-lg"
            style={{
              backgroundColor: 'var(--wh-surface-raised)',
              border: '1px solid var(--wh-border)',
              borderRadius: 'var(--wh-radius-card)',
              color: toast.tone === 'error' ? '#f09483' : 'var(--wh-text-primary)',
            }}
          >
            <span className="min-w-0 flex-1">{toast.message}</span>
            <div className="flex shrink-0 items-center gap-2">
              {toast.onUndo ? (
                <button
                  type="button"
                  onClick={() => {
                    toast.onUndo?.();
                    dismissToast(toast.id);
                  }}
                  className="px-2.5 py-1 text-xs font-medium"
                  style={{
                    backgroundColor: 'var(--wh-accent)',
                    color: 'var(--wh-accent-text)',
                    borderRadius: 'var(--wh-radius-control)',
                  }}
                >
                  {toast.undoLabel || 'Deshacer'}
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Cerrar notificación"
                className="p-1"
                style={{ color: 'var(--wh-text-muted)' }}
              >
                <X size={14} strokeWidth={1.5} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
