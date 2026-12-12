'use client';

import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Monitor,
  Plus,
  Smartphone,
  Tablet,
  Trash2,
} from 'lucide-react';
import type { BlockInstance, PageRecord, SiteConfig } from '@/lib/schema/types';
import { createBlockInstance, getModule, listModules } from '@/modules/registry';
import { ConfirmButton } from '@/design-system/motion/ConfirmButton';
import { PublicSiteShell } from '@/components/renderer/PublicSiteShell';
import { BlockRenderer } from '@/components/renderer/BlockRenderer';
import { useAdmin } from '@/components/admin/AdminProvider';
import { MediaPickerModal } from '@/components/admin/MediaPickerModal';
import { withBasePath } from '@/modules/utils/safe-url';
import { SchemaInspector } from './SchemaInspector';

type ViewportMode = 'desktop' | 'tablet' | 'mobile';

const VIEWPORT_WIDTH: Record<ViewportMode, string> = {
  desktop: '100%',
  tablet: '768px',
  mobile: '390px',
};

export function PageEditor({
  slugParam,
  idParam,
}: {
  slugParam?: string | null;
  idParam?: string | null;
}) {
  const { store, pushToast } = useAdmin();
  const [config, setConfig] = useState<SiteConfig | null>(null);
  const [page, setPage] = useState<PageRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [inspectorTab, setInspectorTab] = useState<'block' | 'seo'>('block');
  const [viewport, setViewport] = useState<ViewportMode>('desktop');
  const [ogPickerOpen, setOgPickerOpen] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const [cfg, pages] = await Promise.all([store.getConfig(), store.listPages()]);
        const target =
          (idParam ? pages.find((p) => p.id === idParam) : null) ??
          (slugParam !== undefined && slugParam !== null
            ? pages.find((p) => p.slug === slugParam)
            : pages.find((p) => p.slug === '') ?? pages[0]) ??
          null;
        if (!active) return;
        setConfig(cfg);
        setPage(target);
        setSelectedBlockId(target?.blocks[0]?.id ?? null);
      } catch (err) {
        pushToast({
          tone: 'error',
          message: err instanceof Error ? err.message : 'No se pudo cargar la página',
        });
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [store, idParam, slugParam, pushToast]);

  if (loading) {
    return (
      <div className="p-8 text-sm" style={{ color: 'var(--wh-text-muted)' }}>
        Cargando editor...
      </div>
    );
  }

  if (!page || !config) {
    return (
      <div className="p-8">
        <p className="text-sm" style={{ color: 'var(--wh-text-secondary)' }}>
          Página no encontrada.
        </p>
        <a
          href={withBasePath('/admin')}
          className="wh-target mt-4 inline-flex items-center gap-2 text-sm underline"
          style={{ color: 'var(--wh-text-primary)' }}
        >
          <ArrowLeft size={16} strokeWidth={1.5} />
          <span>Volver a páginas</span>
        </a>
      </div>
    );
  }

  const modulesCatalog = listModules();
  const selectedBlock = page.blocks.find((b) => b.id === selectedBlockId) ?? null;
  const selectedModuleDef = selectedBlock ? getModule(selectedBlock.type) : null;

  function updateBlocks(updater: (prev: BlockInstance[]) => BlockInstance[]) {
    setPage((prev) => (prev ? { ...prev, blocks: updater(prev.blocks) } : prev));
  }

  function handleAddBlock(type: string) {
    const next = createBlockInstance(type);
    updateBlocks((prev) => [...prev, next]);
    setSelectedBlockId(next.id);
    setCatalogOpen(false);
    setInspectorTab('block');
  }

  function handleMoveBlock(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= page!.blocks.length) return;
    updateBlocks((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
  }

  function handleDuplicateBlock(block: BlockInstance, idx: number) {
    const suffix =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID().slice(0, 6)
        : Math.random().toString(36).slice(2, 8);
    const clone: BlockInstance = {
      ...structuredClone(block),
      id: `${block.type}-${suffix}`,
    };
    updateBlocks((prev) => {
      const copy = [...prev];
      copy.splice(idx + 1, 0, clone);
      return copy;
    });
    setSelectedBlockId(clone.id);
  }

  function handleToggleVisible(id: string) {
    updateBlocks((prev) =>
      prev.map((b) => (b.id === id ? { ...b, visible: b.visible === false } : b))
    );
  }

  function handleDeleteBlock(block: BlockInstance, idx: number) {
    updateBlocks((prev) => prev.filter((b) => b.id !== block.id));
    if (selectedBlockId === block.id) {
      setSelectedBlockId(null);
    }
    pushToast({
      message: 'Bloque eliminado',
      undoLabel: 'Deshacer',
      onUndo: () => {
        updateBlocks((prev) => {
          const copy = [...prev];
          copy.splice(Math.min(idx, copy.length), 0, block);
          return copy;
        });
        setSelectedBlockId(block.id);
      },
    });
  }

  async function handleSaveDraft() {
    if (!page) return;
    try {
      const saved = await store.savePage({
        id: page.id,
        slug: page.slug,
        title: page.title,
        description: page.description,
        ogImage: page.ogImage,
        status: page.status,
        blocks: page.blocks,
        publishedBlocks: page.publishedBlocks,
      });
      setPage(saved);
      pushToast({ message: 'Borrador guardado' });
    } catch (err) {
      pushToast({
        tone: 'error',
        message: err instanceof Error ? err.message : 'No se pudo guardar',
      });
      throw err;
    }
  }

  async function handlePublish() {
    if (!page) return;
    try {
      const saved = await store.savePage({
        id: page.id,
        slug: page.slug,
        title: page.title,
        description: page.description,
        ogImage: page.ogImage,
        status: page.status,
        blocks: page.blocks,
        publishedBlocks: page.publishedBlocks,
      });
      const published = await store.publishPage(saved.id);
      setPage(published);
      pushToast({
        message:
          store.mode === 'github'
            ? 'Publicado en GitHub (el sitio se actualizará en ~1 min)'
            : 'Página publicada',
      });
    } catch (err) {
      pushToast({
        tone: 'error',
        message: err instanceof Error ? err.message : 'No se pudo publicar',
      });
      throw err;
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      {/* Barra superior del editor */}
      <header
        className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
        style={{
          backgroundColor: 'var(--wh-surface)',
          borderBottom: '1px solid var(--wh-border)',
        }}
      >
        <div className="flex items-center gap-3">
          <a
            href={withBasePath('/admin')}
            aria-label="Volver a páginas"
            className="wh-target inline-flex items-center gap-1.5 px-2 text-sm"
            style={{ color: 'var(--wh-text-secondary)' }}
          >
            <ArrowLeft size={16} strokeWidth={1.5} />
            <span className="hidden sm:inline">Páginas</span>
          </a>
          <div>
            <div className="flex items-center gap-2">
              <h1
                className="text-base font-medium"
                style={{ fontFamily: 'var(--wh-font-body)', color: 'var(--wh-text-primary)' }}
              >
                {page.title}
              </h1>
              <span
                className="px-2 py-0.5 text-[11px]"
                style={{
                  backgroundColor: 'var(--wh-surface-raised)',
                  border: '1px solid var(--wh-border)',
                  borderRadius: 'var(--wh-radius-control)',
                  color: 'var(--wh-text-secondary)',
                }}
              >
                {page.status === 'published' ? 'Publicado' : 'Borrador'}
              </span>
            </div>
            <div
              className="text-xs"
              style={{ fontFamily: 'var(--wh-font-mono)', color: 'var(--wh-text-muted)' }}
            >
              /{page.slug}
            </div>
          </div>
        </div>

        {/* Selector de viewport */}
        <div
          className="flex items-center gap-1 p-1"
          style={{
            backgroundColor: 'var(--wh-bg)',
            border: '1px solid var(--wh-border)',
            borderRadius: 'var(--wh-radius-control)',
          }}
        >
          {(
            [
              { id: 'desktop', label: 'Escritorio', Icon: Monitor },
              { id: 'tablet', label: 'Tablet', Icon: Tablet },
              { id: 'mobile', label: 'Móvil', Icon: Smartphone },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setViewport(id)}
              aria-label={label}
              aria-pressed={viewport === id}
              className="inline-flex h-8 items-center gap-1.5 px-2.5 text-xs"
              style={{
                backgroundColor: viewport === id ? 'var(--wh-surface-raised)' : 'transparent',
                color: viewport === id ? 'var(--wh-text-primary)' : 'var(--wh-text-muted)',
                borderRadius: '6px',
              }}
            >
              <Icon size={14} strokeWidth={1.5} />
              <span className="hidden md:inline">{label}</span>
            </button>
          ))}
        </div>

        {/* Acciones de guardado */}
        <div className="flex items-center gap-2">
          <ConfirmButton
            label="Guardar borrador"
            confirmedLabel="Guardado"
            variant="quiet"
            onConfirm={handleSaveDraft}
          />
          <ConfirmButton
            label="Publicar"
            confirmedLabel="Publicado"
            variant="primary"
            onConfirm={handlePublish}
          />
        </div>
      </header>

      {/* 3 Paneles: Estructura | Preview | Inspector */}
      <div className="grid flex-1 grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)_320px]">
        {/* Panel 1: Estructura */}
        <aside
          className="p-4"
          style={{
            backgroundColor: 'var(--wh-surface)',
            borderRight: '1px solid var(--wh-border)',
          }}
        >
          <div className="flex items-center justify-between">
            <h2
              className="text-xs font-medium"
              style={{ fontFamily: 'var(--wh-font-body)', color: 'var(--wh-text-secondary)' }}
            >
              Estructura ({page.blocks.length})
            </h2>
            <button
              type="button"
              onClick={() => setCatalogOpen((v) => !v)}
              aria-expanded={catalogOpen}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium"
              style={{
                backgroundColor: 'var(--wh-accent)',
                color: 'var(--wh-accent-text)',
                borderRadius: 'var(--wh-radius-control)',
              }}
            >
              <Plus size={14} strokeWidth={1.5} />
              <span>Añadir módulo</span>
            </button>
          </div>

          {catalogOpen ? (
            <div
              className="mt-3 space-y-1 p-2"
              style={{
                backgroundColor: 'var(--wh-bg)',
                border: '1px solid var(--wh-border)',
                borderRadius: 'var(--wh-radius-card)',
              }}
            >
              {modulesCatalog.map((mod) => (
                <button
                  key={mod.meta.type}
                  type="button"
                  onClick={() => handleAddBlock(mod.meta.type)}
                  className="flex w-full flex-col items-start px-2.5 py-2 text-left transition-colors hover:bg-white/5"
                  style={{ borderRadius: 'var(--wh-radius-control)' }}
                >
                  <span className="text-xs font-medium" style={{ color: 'var(--wh-text-primary)' }}>
                    {mod.meta.label}
                  </span>
                  <span className="text-[11px]" style={{ color: 'var(--wh-text-muted)' }}>
                    {mod.meta.description}
                  </span>
                </button>
              ))}
            </div>
          ) : null}

          <ul className="mt-4 space-y-2">
            {page.blocks.map((block, idx) => {
              const mod = getModule(block.type);
              const selected = block.id === selectedBlockId;
              const hidden = block.visible === false;

              return (
                <li
                  key={block.id}
                  className="p-2.5"
                  style={{
                    backgroundColor: selected ? 'var(--wh-surface-raised)' : 'var(--wh-bg)',
                    border: `1px solid ${selected ? 'var(--wh-accent)' : 'var(--wh-border)'}`,
                    borderRadius: 'var(--wh-radius-card)',
                    opacity: hidden ? 0.55 : 1,
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedBlockId(block.id);
                      setInspectorTab('block');
                    }}
                    className="w-full text-left text-xs font-medium"
                    style={{ color: 'var(--wh-text-primary)' }}
                  >
                    {mod?.meta.label ?? block.type}
                  </button>

                  <div className="mt-2 flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleMoveBlock(idx, -1)}
                        disabled={idx === 0}
                        aria-label={`Subir ${mod?.meta.label ?? block.type}`}
                        className="p-1 disabled:opacity-35"
                        style={{ color: 'var(--wh-text-secondary)' }}
                      >
                        <ArrowUp size={14} strokeWidth={1.5} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveBlock(idx, 1)}
                        disabled={idx === page.blocks.length - 1}
                        aria-label={`Bajar ${mod?.meta.label ?? block.type}`}
                        className="p-1 disabled:opacity-35"
                        style={{ color: 'var(--wh-text-secondary)' }}
                      >
                        <ArrowDown size={14} strokeWidth={1.5} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDuplicateBlock(block, idx)}
                        aria-label={`Duplicar ${mod?.meta.label ?? block.type}`}
                        className="p-1"
                        style={{ color: 'var(--wh-text-secondary)' }}
                      >
                        <Copy size={14} strokeWidth={1.5} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleVisible(block.id)}
                        aria-label={hidden ? 'Mostrar bloque' : 'Ocultar bloque'}
                        className="p-1"
                        style={{ color: 'var(--wh-text-secondary)' }}
                      >
                        {hidden ? (
                          <EyeOff size={14} strokeWidth={1.5} />
                        ) : (
                          <Eye size={14} strokeWidth={1.5} />
                        )}
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDeleteBlock(block, idx)}
                      aria-label={`Eliminar ${mod?.meta.label ?? block.type}`}
                      className="p-1"
                      style={{ color: 'var(--wh-text-muted)' }}
                    >
                      <Trash2 size={14} strokeWidth={1.5} />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </aside>

        {/* Panel 2: Vista previa en vivo */}
        <section
          aria-label="Vista previa en vivo"
          className="overflow-auto p-4 sm:p-6"
          style={{ backgroundColor: 'var(--wh-bg)' }}
        >
          <div
            className="mx-auto overflow-hidden shadow-lg"
            style={{
              width: VIEWPORT_WIDTH[viewport],
              maxWidth: '100%',
              border: '1px solid var(--wh-border)',
              borderRadius: 'var(--wh-radius-panel)',
            }}
          >
            <PublicSiteShell config={config}>
              <BlockRenderer blocks={page.blocks} isPreview />
            </PublicSiteShell>
          </div>
        </section>

        {/* Panel 3: Inspector */}
        <aside
          className="p-4"
          style={{
            backgroundColor: 'var(--wh-surface)',
            borderLeft: '1px solid var(--wh-border)',
          }}
        >
          <div
            className="mb-4 grid grid-cols-2 gap-1 p-1"
            style={{
              backgroundColor: 'var(--wh-bg)',
              border: '1px solid var(--wh-border)',
              borderRadius: 'var(--wh-radius-control)',
            }}
          >
            <button
              type="button"
              onClick={() => setInspectorTab('block')}
              className="h-8 text-xs font-medium"
              style={{
                backgroundColor: inspectorTab === 'block' ? 'var(--wh-surface-raised)' : 'transparent',
                color: inspectorTab === 'block' ? 'var(--wh-text-primary)' : 'var(--wh-text-muted)',
                borderRadius: '6px',
              }}
            >
              Bloque
            </button>
            <button
              type="button"
              onClick={() => setInspectorTab('seo')}
              className="h-8 text-xs font-medium"
              style={{
                backgroundColor: inspectorTab === 'seo' ? 'var(--wh-surface-raised)' : 'transparent',
                color: inspectorTab === 'seo' ? 'var(--wh-text-primary)' : 'var(--wh-text-muted)',
                borderRadius: '6px',
              }}
            >
              SEO y página
            </button>
          </div>

          {inspectorTab === 'block' ? (
            selectedBlock && selectedModuleDef ? (
              <SchemaInspector
                moduleDef={selectedModuleDef}
                value={selectedBlock.props}
                onChange={(nextProps) => {
                  updateBlocks((prev) =>
                    prev.map((b) =>
                      b.id === selectedBlock.id ? { ...b, props: nextProps } : b
                    )
                  );
                }}
              />
            ) : (
              <p className="text-xs" style={{ color: 'var(--wh-text-muted)' }}>
                Selecciona un bloque en la estructura para editar sus propiedades.
              </p>
            )
          ) : (
            <div className="space-y-3.5">
              <div>
                <label
                  htmlFor="seo-title"
                  className="mb-1 block text-xs"
                  style={{ color: 'var(--wh-text-secondary)' }}
                >
                  Título de página
                </label>
                <input
                  id="seo-title"
                  type="text"
                  value={page.title}
                  onChange={(e) => setPage({ ...page, title: e.target.value })}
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
                  htmlFor="seo-slug"
                  className="mb-1 block text-xs"
                  style={{ color: 'var(--wh-text-secondary)' }}
                >
                  Slug (ruta URL)
                </label>
                <input
                  id="seo-slug"
                  type="text"
                  value={page.slug}
                  disabled={page.slug === ''}
                  onChange={(e) =>
                    setPage({
                      ...page,
                      slug: e.target.value
                        .toLowerCase()
                        .replace(/[^a-z0-9-]+/g, '-')
                        .replace(/^-+|-+$/g, ''),
                    })
                  }
                  className="wh-target w-full px-3 text-sm disabled:opacity-50"
                  style={{
                    backgroundColor: 'var(--wh-surface-raised)',
                    border: '1px solid var(--wh-border)',
                    borderRadius: 'var(--wh-radius-control)',
                    color: 'var(--wh-text-primary)',
                    fontFamily: 'var(--wh-font-mono)',
                  }}
                />
              </div>

              <div>
                <label
                  htmlFor="seo-desc"
                  className="mb-1 block text-xs"
                  style={{ color: 'var(--wh-text-secondary)' }}
                >
                  Meta descripción
                </label>
                <textarea
                  id="seo-desc"
                  rows={3}
                  value={page.description}
                  onChange={(e) => setPage({ ...page, description: e.target.value })}
                  className="w-full px-3 py-2 text-sm"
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
                  htmlFor="seo-og"
                  className="mb-1 block text-xs"
                  style={{ color: 'var(--wh-text-secondary)' }}
                >
                  Imagen OpenGraph
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="seo-og"
                    type="text"
                    value={page.ogImage}
                    onChange={(e) => setPage({ ...page, ogImage: e.target.value })}
                    className="wh-target min-w-0 flex-1 px-3 text-sm"
                    style={{
                      backgroundColor: 'var(--wh-surface-raised)',
                      border: '1px solid var(--wh-border)',
                      borderRadius: 'var(--wh-radius-control)',
                      color: 'var(--wh-text-primary)',
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setOgPickerOpen(true)}
                    className="wh-target inline-flex items-center gap-1.5 px-3 text-xs font-medium"
                    style={{
                      backgroundColor: 'var(--wh-bg)',
                      border: '1px solid var(--wh-border)',
                      borderRadius: 'var(--wh-radius-control)',
                      color: 'var(--wh-text-primary)',
                    }}
                  >
                    <ImageIcon size={14} strokeWidth={1.5} />
                    <span>Elegir</span>
                  </button>
                </div>
                <MediaPickerModal
                  open={ogPickerOpen}
                  onClose={() => setOgPickerOpen(false)}
                  onSelect={(item) => setPage({ ...page, ogImage: item.url })}
                />
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
