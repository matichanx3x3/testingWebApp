'use client';

import React, { useState } from 'react';
import { KeyRound, Lock } from 'lucide-react';
import { clearStoredGitHubToken, setStoredGitHubToken } from '@/lib/store';
import { withBasePath } from '@/modules/utils/safe-url';
import { useAdmin } from './AdminProvider';

export function AdminLoginView({ onSuccess }: { onSuccess?: () => void }) {
  const { mode, store, markAuthenticated } = useAdmin();
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [pat, setPat] = useState('');
  const [rememberPat, setRememberPat] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const githubRepo = process.env.NEXT_PUBLIC_GITHUB_REPO ?? '';
  const githubBranch = process.env.NEXT_PUBLIC_GITHUB_BRANCH ?? 'main';

  async function handleServerLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch(withBasePath('/api/auth/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ username, password }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { message?: string };
        setError(body.message || 'Credenciales inválidas');
        return;
      }
      markAuthenticated();
      onSuccess?.();
    } catch {
      setError('No se pudo conectar con el servidor');
    } finally {
      setBusy(false);
    }
  }

  async function handleGitHubLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!pat.trim()) {
      setError('Introduce tu Fine-Grained PAT de GitHub');
      return;
    }
    setBusy(true);
    setStoredGitHubToken(pat.trim(), rememberPat);
    try {
      await store.getConfig();
      markAuthenticated();
      onSuccess?.();
    } catch (err) {
      clearStoredGitHubToken();
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo validar el token contra el repositorio'
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="wh-admin-shell flex min-h-screen items-center justify-center p-6">
      <div
        className="w-full max-w-md p-6 sm:p-8"
        style={{
          backgroundColor: 'var(--wh-surface)',
          border: '1px solid var(--wh-border)',
          borderRadius: 'var(--wh-radius-panel)',
        }}
      >
        <div className="flex items-center gap-3">
          <span
            className="inline-flex h-10 w-10 items-center justify-center"
            style={{
              backgroundColor: 'var(--wh-surface-raised)',
              border: '1px solid var(--wh-border)',
              borderRadius: 'var(--wh-radius-control)',
              color: 'var(--wh-text-primary)',
            }}
          >
            {mode === 'github' ? (
              <KeyRound size={18} strokeWidth={1.5} />
            ) : (
              <Lock size={18} strokeWidth={1.5} />
            )}
          </span>
          <div>
            <h1
              className="text-xl font-medium tracking-tight"
              style={{ fontFamily: 'var(--wh-font-body)', color: 'var(--wh-text-primary)' }}
            >
              Acceso al estudio
            </h1>
            <p className="text-xs" style={{ color: 'var(--wh-text-muted)' }}>
              {mode === 'github' ? 'Modo GitHub Pages (Git-Backed)' : 'Modo Servidor (SQLite)'}
            </p>
          </div>
        </div>

        {mode === 'github' ? (
          <form onSubmit={handleGitHubLogin} className="mt-6 space-y-4">
            <div
              className="p-3 text-xs"
              style={{
                backgroundColor: 'var(--wh-surface-raised)',
                border: '1px solid var(--wh-border)',
                borderRadius: 'var(--wh-radius-control)',
                color: 'var(--wh-text-secondary)',
              }}
            >
              <div>
                Repositorio:{' '}
                <code style={{ fontFamily: 'var(--wh-font-mono)', color: 'var(--wh-text-primary)' }}>
                  {githubRepo || 'Sin configurar (NEXT_PUBLIC_GITHUB_REPO)'}
                </code>
              </div>
              <div className="mt-1">
                Rama:{' '}
                <code style={{ fontFamily: 'var(--wh-font-mono)', color: 'var(--wh-text-primary)' }}>
                  {githubBranch}
                </code>
              </div>
            </div>

            <div>
              <label
                htmlFor="wh-gh-pat"
                className="mb-1.5 block text-sm"
                style={{ color: 'var(--wh-text-secondary)' }}
              >
                Fine-Grained PAT (Contents: Read & Write)
              </label>
              <input
                id="wh-gh-pat"
                type="password"
                autoComplete="off"
                value={pat}
                onChange={(e) => setPat(e.target.value)}
                placeholder="github_pat_..."
                className="wh-target w-full px-3 text-sm"
                style={{
                  backgroundColor: 'var(--wh-surface-raised)',
                  border: '1px solid var(--wh-border)',
                  borderRadius: 'var(--wh-radius-control)',
                  color: 'var(--wh-text-primary)',
                }}
              />
            </div>

            <label
              className="flex cursor-pointer items-center gap-2 text-sm"
              style={{ color: 'var(--wh-text-secondary)' }}
            >
              <input
                type="checkbox"
                checked={rememberPat}
                onChange={(e) => setRememberPat(e.target.checked)}
              />
              <span>Recordar en este navegador</span>
            </label>

            <div className="min-h-5 text-sm" role="alert" style={{ color: '#e07a68' }}>
              {error}
            </div>

            <button
              type="submit"
              disabled={busy}
              className="wh-target w-full px-4 text-sm font-medium transition-opacity hover:opacity-90 disabled:opacity-60"
              style={{
                backgroundColor: 'var(--wh-accent)',
                color: 'var(--wh-accent-text)',
                borderRadius: 'var(--wh-radius-control)',
              }}
            >
              {busy ? 'Verificando token' : 'Conectar con GitHub'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleServerLogin} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="wh-user"
                className="mb-1.5 block text-sm"
                style={{ color: 'var(--wh-text-secondary)' }}
              >
                Usuario
              </label>
              <input
                id="wh-user"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="wh-target w-full px-3 text-sm"
                style={{
                  backgroundColor: 'var(--wh-surface-raised)',
                  border: '1px solid var(--wh-border)',
                  borderRadius: 'var(--wh-radius-control)',
                  color: 'var(--wh-text-primary)',
                }}
              />
            </div>

            <div>
              <label
                htmlFor="wh-pass"
                className="mb-1.5 block text-sm"
                style={{ color: 'var(--wh-text-secondary)' }}
              >
                Contraseña
              </label>
              <input
                id="wh-pass"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="wh-target w-full px-3 text-sm"
                style={{
                  backgroundColor: 'var(--wh-surface-raised)',
                  border: '1px solid var(--wh-border)',
                  borderRadius: 'var(--wh-radius-control)',
                  color: 'var(--wh-text-primary)',
                }}
              />
            </div>

            <div className="min-h-5 text-sm" role="alert" style={{ color: '#e07a68' }}>
              {error}
            </div>

            <button
              type="submit"
              disabled={busy}
              className="wh-target w-full px-4 text-sm font-medium transition-opacity hover:opacity-90 disabled:opacity-60"
              style={{
                backgroundColor: 'var(--wh-accent)',
                color: 'var(--wh-accent-text)',
                borderRadius: 'var(--wh-radius-control)',
              }}
            >
              {busy ? 'Entrando' : 'Entrar al estudio'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
