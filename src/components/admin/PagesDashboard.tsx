'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Copy, ExternalLink, FilePlus2, Pencil, Trash2, X } from 'lucide-react';
import type { PageRecord } from '@/lib/schema/types';
import { withBasePath } from '@/modules/utils/safe-url';
import { useAdmin } from './AdminProvider';

function slugifyTitle(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function PagesDashboard() {
  const { store, pushToast } = useAdmin();
  const router = useRouter();
  const [pages, setPages] = useState<PageRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSlug, setNewSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<PageRecord | null>(null);
  const [confirmTitle, setConfirmTitle] = useState('');

  const loadPages = useCallback(async () => {
    setLoading(true);
    try {
      setPages(await store.listPages());
    } catch (err) {
      pushToast({
        tone: 'error',
        message: err instanceof Error ? err.message : 'No se pudieron cargar las páginas',
      });
    } finally {
      setLoading(false);
    }
  }, [store, pushToast]);

  useEffect(() => {
    loadPages();
  }, [loadPages]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const title = newTitle.trim();
    const slug = slugifyTitle(newSlug || title);
    if (!title || !slug) {
      pushToast({ tone: 'error', message: 'Indica un título y slug válidos' });
      return;
    }
    setCreating(true);
    try {
      const created = await store.savePage({
        title,
        slug,
        description: '',
        ogImage: '',
        status: 'draft',
        blocks: [
          {
            id: `hero-${Date.now().toString(36)}`,
            type: 'hero',
            visible: true,
            props: { headline: title, subtitle: '' },
          },
        ],
      });
      setPages((prev) => [...prev, created]);
      setNewTitle('');
      setNewSlug('');
      setSlugTouched(false);
      router.push(`/admin/editor?id=${encodeURIComponent(created.id)}`);
    } catch (err) {
      pushToast({
        tone: 'error',
        message: err instanceof Error ? err.message : 'No se pudo crear la página',
      });
    } finally {
      setCreating(false);
    }
  }

  async function handleDuplicate(page: PageRecord) {
    const suffix = Math.random().toString(36).slice(2, 6);
    const baseSlug = page.slug || 'inicio';
    try {
      const copy = await store.savePage({
        title: `${page.title} (copia)`,
        slug: `${baseSlug}-copia-${suffix}`,
        description: page.description,
        ogImage: page.ogImage,
        status: 'draft',
        blocks: structuredClone(page.blocks),
      });
      setPages((prev) => [...prev, copy]);
      pushToast({ message: `Página "${copy.title}" duplicada` });
    } catch (err) {
      pushToast({
        tone: 'error',
        message: err instanceof Error ? err.message : 'No se pudo duplicar la página',
      });
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget || confirmTitle !== deleteTarget.title) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    setConfirmTitle('');
    try {
      await store.deletePage(target.id);
      setPages((prev) => prev.filter((p) => p.id !== target.id));
      pushToast({ message: `Página "${target.title}" eliminada` });
    } catch (err) {
      pushToast({
        tone: 'error',
        message: err instanceof Error ? err.message : 'No se pudo eliminar la página',
      });
    }
  }

  return (
    <div className="p-6 md:p-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1
            className="text-2xl font-medium tracking-tight"
            style={{ fontFamily: 'var(--wh-font-body)', color: 'var(--wh-text-primary)' }}
          >
            Páginas
          </h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--wh-text-secondary)' }}>
            Crea, organiza y publica las rutas de tu sitio.
          </p>
        </div>
      </div>

      {/* Nueva página */}
      <form
        onSubmit={handleCreate}
        className="mb-6 grid grid-cols-1 gap-3 p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
        style={{
          backgroundColor: 'var(--wh-surface)',
          border: '1px solid var(--wh-border)',
          borderRadius: 'var(--wh-radius-card)',
        }}
      >
        <div>
          <label
            htmlFor="new-page-title"
            className="mb-1 block text-xs"
            style={{ color: 'var(--wh-text-secondary)' }}
          >
            Título de nueva página
          </label>
          <input
            id="new-page-title"
            type="text"
            value={newTitle}
            onChange={(e) => {
              const v = e.target.value;
              setNewTitle(v);
              if (!slugTouched) setNewSlug(slugifyTitle(v));
            }}
            placeholder="Proyectos"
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
            htmlFor="new-page-slug"
            className="mb-1 block text-xs"
            style={{ color: 'var(--wh-text-secondary)' }}
          >
            Ruta URL (slug)
          </label>
          <input
            id="new-page-slug"
            type="text"
            value={newSlug}
            onChange={(e) => {
              setSlugTouched(true);
              setNewSlug(slugifyTitle(e.target.value));
            }}
            placeholder="proyectos"
            className="wh-target w-full px-3 text-sm"
            style={{
              backgroundColor: 'var(--wh-surface-raised)',
              border: '1px solid var(--wh-border)',
              borderRadius: 'var(--wh-radius-control)',
              color: 'var(--wh-text-primary)',
              fontFamily: 'var(--wh-font-mono)',
            }}
          />
        </div>

        <button
          type="submit"
          disabled={creating}
          className="wh-target inline-flex items-center justify-center gap-2 px-4 text-sm font-medium transition-opacity hover:opacity-90 disabled:opacity-60"
          style={{
            backgroundColor: 'var(--wh-accent)',
            color: 'var(--wh-accent-text)',
            borderRadius: 'var(--wh-radius-control)',
          }}
        >
          <FilePlus2 size={16} strokeWidth={1.5} />
          <span>{creating ? 'Creando...' : 'Crear página'}</span>
        </button>
      </form>

      {/* Listado */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-16 animate-pulse"
              style={{
                backgroundColor: 'var(--wh-surface)',
                borderRadius: 'var(--wh-radius-card)',
              }}
            />
          ))}
        </div>
      ) : (
        <div
          className="overflow-hidden"
          style={{
            backgroundColor: 'var(--wh-surface)',
            border: '1px solid var(--wh-border)',
            borderRadius: 'var(--wh-radius-card)',
          }}
        >
          <ul className="divide-y" style={{ borderColor: 'var(--wh-border)' }}>
            {pages.map((page) => {
              const isHome = page.slug === '';
              const publicUrl = isHome ? '/' : `/${page.slug}`;
              return (
                <li
                  key={page.id}
                  className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"
                  style={{ borderColor: 'var(--wh-border)' }}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="text-base font-medium"
                        style={{ color: 'var(--wh-text-primary)' }}
                      >
                        {page.title}
                      </span>
                      <span
                        className="px-2 py-0.5 text-[11px]"
                        style={{
                          backgroundColor: 'var(--wh-surface-raised)',
                          border: '1px solid var(--wh-border)',
                          borderRadius: 'var(--wh-radius-control)',
                          color:
                            page.status === 'published'
                              ? 'var(--wh-text-primary)'
                              : 'var(--wh-text-muted)',
                        }}
                      >
                        {page.status === 'published' ? 'Publicado' : 'Borrador'}
                      </span>
                    </div>
                    <div
                      className="wh-tabular mt-1 flex items-center gap-3 text-xs"
                      style={{ fontFamily: 'var(--wh-font-mono)', color: 'var(--wh-text-muted)' }}
                    >
                      <span>{publicUrl}</span>
                      <span>{page.blocks.length} bloques</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={withBasePath(`/admin/editor?id=${encodeURIComponent(page.id)}`)}
                      className="wh-target inline-flex items-center gap-1.5 px-3 text-xs font-medium"
                      style={{
                        backgroundColor: 'var(--wh-accent)',
                        color: 'var(--wh-accent-text)',
                        borderRadius: 'var(--wh-radius-control)',
                      }}
                    >
                      <Pencil size={14} strokeWidth={1.5} />
                      <span>Editar</span>
                    </a>

                    <button
                      type="button"
                      onClick={() => handleDuplicate(page)}
                      aria-label={`Duplicar ${page.title}`}
                      className="wh-target inline-flex items-center gap-1.5 px-3 text-xs"
                      style={{
                        backgroundColor: 'var(--wh-surface-raised)',
                        border: '1px solid var(--wh-border)',
                        borderRadius: 'var(--wh-radius-control)',
                        color: 'var(--wh-text-primary)',
                      }}
                    >
                      <Copy size={14} strokeWidth={1.5} />
                      <span>Duplicar</span>
                    </button>

                    {page.status === 'published' ? (
                      <a
                        href={withBasePath(publicUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Abrir ${page.title}`}
                        className="wh-target inline-flex items-center justify-center px-3 text-xs"
                        style={{
                          backgroundColor: 'var(--wh-surface-raised)',
                          border: '1px solid var(--wh-border)',
                          borderRadius: 'var(--wh-radius-control)',
                          color: 'var(--wh-text-secondary)',
                        }}
                      >
                        <ExternalLink size={14} strokeWidth={1.5} />
                      </a>
                    ) : null}

                    {!isHome ? (
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteTarget(page);
                          setConfirmTitle('');
                        }}
                        aria-label={`Eliminar ${page.title}`}
                        className="wh-target inline-flex items-center justify-center px-3 text-xs"
                        style={{
                          backgroundColor: 'var(--wh-surface-raised)',
                          border: '1px solid var(--wh-border)',
                          borderRadius: 'var(--wh-radius-control)',
                          color: 'var(--wh-text-muted)',
                        }}
                      >
                        <Trash2 size={14} strokeWidth={1.5} />
                      </button>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* Modal Poka-yoke para eliminación irreversible */}
      {deleteTarget ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Confirmar eliminación de ${deleteTarget.title}`}
          onClick={() => setDeleteTarget(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md p-6"
            style={{
              backgroundColor: 'var(--wh-surface)',
              border: '1px solid var(--wh-border)',
              borderRadius: 'var(--wh-radius-panel)',
            }}
          >
            <div className="flex items-start justify-between gap-4">
              <h2
                className="text-lg font-medium"
                style={{ fontFamily: 'var(--wh-font-body)', color: 'var(--wh-text-primary)' }}
              >
                Eliminar página
              </h2>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                aria-label="Cancelar"
                className="p-1"
                style={{ color: 'var(--wh-text-muted)' }}
              >
                <X size={18} strokeWidth={1.5} />
              </button>
            </div>

            <p className="mt-2 text-sm" style={{ color: 'var(--wh-text-secondary)' }}>
              Esta acción no se puede deshacer. Escribe{' '}
              <strong style={{ color: 'var(--wh-text-primary)' }}>{deleteTarget.title}</strong>{' '}
              para confirmar.
            </p>

            <input
              type="text"
              aria-label="Confirmar nombre de la página"
              value={confirmTitle}
              onChange={(e) => setConfirmTitle(e.target.value)}
              placeholder={deleteTarget.title}
              className="wh-target mt-4 w-full px-3 text-sm"
              style={{
                backgroundColor: 'var(--wh-surface-raised)',
                border: '1px solid var(--wh-border)',
                borderRadius: 'var(--wh-radius-control)',
                color: 'var(--wh-text-primary)',
              }}
            />

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="wh-target px-4 text-sm"
                style={{
                  backgroundColor: 'var(--wh-surface-raised)',
                  border: '1px solid var(--wh-border)',
                  borderRadius: 'var(--wh-radius-control)',
                  color: 'var(--wh-text-primary)',
                }}
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={confirmTitle !== deleteTarget.title}
                onClick={handleConfirmDelete}
                className="wh-target px-4 text-sm font-medium disabled:opacity-40"
                style={{
                  backgroundColor: '#b43c2b',
                  color: '#ffffff',
                  borderRadius: 'var(--wh-radius-control)',
                }}
              >
                Eliminar {deleteTarget.title}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
