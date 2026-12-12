'use client';

import React, { useEffect, useState } from 'react';
import { Download, Plus, Trash2, Upload } from 'lucide-react';
import {
  SiteSnapshotSchema,
  type MotionPace,
  type NavPresetId,
  type PageRecord,
  type RevealStyle,
  type SiteConfig,
} from '@/lib/schema/types';
import { THEME_PRESETS } from '@/design-system/themes/presets';
import { resolveTheme } from '@/design-system/themes/resolve-theme';
import { ConfirmButton } from '@/design-system/motion/ConfirmButton';
import { PublicSiteShell } from '@/components/renderer/PublicSiteShell';
import { heroModule } from '@/modules/builtin/hero';
import { useAdmin } from './AdminProvider';

type SettingsTab = 'identity' | 'theme' | 'nav-motion' | 'portability';

const NAV_PRESET_OPTIONS: { id: NavPresetId; label: string; summary: string }[] = [
  {
    id: 'minimal-pill-morph',
    label: 'Minimal Pill Morph',
    summary: 'Píldora flotante que se expande al menú con física spring.',
  },
  {
    id: 'editorial-serif-drawer',
    label: 'Editorial Serif Drawer',
    summary: 'Panel lateral con backdrop-blur y tipografía editorial.',
  },
  {
    id: 'interactive-preview-morph',
    label: 'Interactive Preview Morph',
    summary: 'Menú dividido con vista previa reactiva de cada sección.',
  },
  {
    id: 'page-drop',
    label: 'Page Drop / Push-Down',
    summary: 'Desplaza el contenido principal para revelar el directorio superior.',
  },
];

export function SettingsStudio() {
  const { store, pushToast } = useAdmin();
  const [draft, setDraft] = useState<SiteConfig | null>(null);
  const [pages, setPages] = useState<PageRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<SettingsTab>('theme');
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const [cfg, pageList] = await Promise.all([
          store.getConfig(),
          store.listPages().catch(() => [] as PageRecord[]),
        ]);
        if (active) {
          setDraft(cfg);
          setPages(pageList);
        }
      } catch (err) {
        pushToast({
          tone: 'error',
          message: err instanceof Error ? err.message : 'No se pudo cargar la configuración',
        });
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [store, pushToast]);

  if (loading || !draft) {
    return (
      <div className="p-8 text-sm" style={{ color: 'var(--wh-text-muted)' }}>
        Cargando diseño y ajustes...
      </div>
    );
  }

  const themeResolution = resolveTheme(draft.theme);
  const currentConfig = draft;

  async function handleSave() {
    try {
      const saved = await store.saveConfig(currentConfig);
      setDraft(saved);
      pushToast({
        message:
          store.mode === 'github'
            ? 'Ajustes guardados en GitHub'
            : 'Ajustes guardados',
      });
    } catch (err) {
      pushToast({
        tone: 'error',
        message: err instanceof Error ? err.message : 'No se pudo guardar la configuración',
      });
      throw err;
    }
  }

  async function handleExportJson() {
    try {
      const snap = await store.exportSnapshot();
      const blob = new Blob([JSON.stringify(snap, null, 2) + '\n'], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'site-export.json';
      a.click();
      URL.revokeObjectURL(url);
      pushToast({ message: 'Snapshot site-export.json exportado' });
    } catch (err) {
      pushToast({
        tone: 'error',
        message: err instanceof Error ? err.message : 'Error al exportar JSON',
      });
    }
  }

  async function handleImportJson(file: File | undefined) {
    if (!file) return;
    setImporting(true);
    try {
      const parsed = SiteSnapshotSchema.safeParse(JSON.parse(await file.text()));
      if (!parsed.success) {
        pushToast({ tone: 'error', message: 'El archivo JSON no cumple el esquema de WebAppHub' });
        return;
      }
      const savedCfg = await store.saveConfig(parsed.data.config);
      for (const page of parsed.data.pages) {
        await store.savePage({
          id: page.id,
          slug: page.slug,
          title: page.title,
          description: page.description,
          ogImage: page.ogImage,
          status: page.status,
          blocks: page.blocks,
          publishedBlocks: page.publishedBlocks,
        });
      }
      setDraft(savedCfg);
      pushToast({ message: 'Snapshot importado correctamente' });
    } catch (err) {
      pushToast({
        tone: 'error',
        message: err instanceof Error ? err.message : 'No se pudo importar el snapshot',
      });
    } finally {
      setImporting(false);
    }
  }

  const inputStyle: React.CSSProperties = {
    backgroundColor: 'var(--wh-surface-raised)',
    border: '1px solid var(--wh-border)',
    borderRadius: 'var(--wh-radius-control)',
    color: 'var(--wh-text-primary)',
  };

  return (
    <div className="p-6 md:p-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1
            className="text-2xl font-medium tracking-tight"
            style={{ fontFamily: 'var(--wh-font-body)', color: 'var(--wh-text-primary)' }}
          >
            Diseño y ajustes
          </h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--wh-text-secondary)' }}>
            Combina tema, patrón de navegación y microinteracciones con vista previa en vivo.
          </p>
        </div>

        <ConfirmButton
          label="Guardar ajustes"
          confirmedLabel="Guardado"
          variant="primary"
          onConfirm={handleSave}
        />
      </div>

      {/* Pestañas (Ley de Hick: 4 opciones) */}
      <div
        role="tablist"
        aria-label="Secciones de configuración"
        className="mb-6 flex flex-wrap gap-1 p-1"
        style={{
          backgroundColor: 'var(--wh-surface)',
          border: '1px solid var(--wh-border)',
          borderRadius: 'var(--wh-radius-card)',
        }}
      >
        {(
          [
            { id: 'theme', label: 'Tema' },
            { id: 'nav-motion', label: 'Navegación y Motion' },
            { id: 'identity', label: 'Identidad y pie' },
            { id: 'portability', label: 'Portabilidad JSON' },
          ] as const
        ).map(({ id, label }) => (
          <button
            key={id}
            role="tab"
            type="button"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className="wh-target px-4 text-sm font-medium"
            style={{
              backgroundColor: tab === id ? 'var(--wh-surface-raised)' : 'transparent',
              color: tab === id ? 'var(--wh-text-primary)' : 'var(--wh-text-muted)',
              borderRadius: 'var(--wh-radius-control)',
            }}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-8 xl:grid-cols-12">
        <div className={tab === 'theme' || tab === 'nav-motion' ? 'xl:col-span-6' : 'xl:col-span-12'}>
          {tab === 'theme' ? (
            <div className="space-y-6">
              <div>
                <h2
                  className="mb-3 text-sm font-medium"
                  style={{ fontFamily: 'var(--wh-font-body)', color: 'var(--wh-text-primary)' }}
                >
                  Preset de diseño (Hallmark Floor)
                </h2>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {Object.values(THEME_PRESETS).map((preset) => {
                    const selected = draft.theme.preset === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() =>
                          setDraft({ ...draft, theme: { preset: preset.id } })
                        }
                        className="flex flex-col items-start p-4 text-left"
                        style={{
                          backgroundColor: 'var(--wh-surface)',
                          border: `1px solid ${selected ? 'var(--wh-accent)' : 'var(--wh-border)'}`,
                          borderRadius: 'var(--wh-radius-card)',
                        }}
                      >
                        <div className="flex w-full items-center justify-between">
                          <span className="text-sm font-medium" style={{ color: 'var(--wh-text-primary)' }}>
                            {preset.name}
                          </span>
                          <span
                            className="inline-block h-4 w-4 rounded-full border"
                            style={{
                              backgroundColor: preset.tokens.accent,
                              borderColor: 'var(--wh-border)',
                            }}
                          />
                        </div>
                        <span className="mt-1 text-xs" style={{ color: 'var(--wh-text-muted)' }}>
                          {preset.character}
                        </span>
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        theme: {
                          preset: 'custom',
                          custom: draft.theme.custom ?? {
                            bg: themeResolution.tokens.bg,
                            surface: themeResolution.tokens.surface,
                            textPrimary: themeResolution.tokens.textPrimary,
                            accent: themeResolution.tokens.accent,
                            accentText: themeResolution.tokens.accentText,
                            radiusControl: themeResolution.tokens.radiusControl,
                            radiusCard: themeResolution.tokens.radiusCard,
                            containerMax: themeResolution.tokens.containerMax,
                          },
                        },
                      })
                    }
                    className="flex flex-col items-start p-4 text-left"
                    style={{
                      backgroundColor: 'var(--wh-surface)',
                      border: `1px solid ${draft.theme.preset === 'custom' ? 'var(--wh-accent)' : 'var(--wh-border)'}`,
                      borderRadius: 'var(--wh-radius-card)',
                    }}
                  >
                    <span className="text-sm font-medium" style={{ color: 'var(--wh-text-primary)' }}>
                      Custom
                    </span>
                    <span className="mt-1 text-xs" style={{ color: 'var(--wh-text-muted)' }}>
                      Personaliza tokens manteniendo las reglas de The Floor
                    </span>
                  </button>
                </div>
              </div>

              {draft.theme.preset === 'custom' ? (
                <div
                  className="space-y-4 p-4"
                  style={{
                    backgroundColor: 'var(--wh-surface)',
                    border: '1px solid var(--wh-border)',
                    borderRadius: 'var(--wh-radius-card)',
                  }}
                >
                  <div className="text-sm font-medium" style={{ color: 'var(--wh-text-primary)' }}>
                    Tokens personalizados
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {(
                      [
                        { key: 'bg', label: 'Fondo principal' },
                        { key: 'surface', label: 'Superficie' },
                        { key: 'textPrimary', label: 'Texto principal' },
                        { key: 'accent', label: 'Color de acento' },
                        { key: 'accentText', label: 'Texto sobre acento' },
                      ] as const
                    ).map(({ key, label }) => {
                      const val =
                        draft.theme.custom?.[key] ?? themeResolution.tokens[key];
                      return (
                        <div key={key}>
                          <label
                            htmlFor={`custom-${key}`}
                            className="mb-1 block text-xs"
                            style={{ color: 'var(--wh-text-secondary)' }}
                          >
                            {label}
                          </label>
                          <div className="flex items-center gap-2">
                            <input
                              type="color"
                              aria-label={`${label} color`}
                              value={/^#[0-9a-fA-F]{6}$/.test(val) ? val : '#171614'}
                              onChange={(e) =>
                                setDraft({
                                  ...draft,
                                  theme: {
                                    preset: 'custom',
                                    custom: { ...(draft.theme.custom ?? {}), [key]: e.target.value },
                                  },
                                })
                              }
                              className="h-10 w-10 cursor-pointer border-0 bg-transparent p-0"
                            />
                            <input
                              id={`custom-${key}`}
                              type="text"
                              value={val}
                              onChange={(e) =>
                                setDraft({
                                  ...draft,
                                  theme: {
                                    preset: 'custom',
                                    custom: { ...(draft.theme.custom ?? {}), [key]: e.target.value },
                                  },
                                })
                              }
                              className="wh-target min-w-0 flex-1 px-3 text-sm"
                              style={{ ...inputStyle, fontFamily: 'var(--wh-font-mono)' }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {themeResolution.warnings.length > 0 ? (
                    <div
                      role="status"
                      className="p-3 text-xs"
                      style={{
                        backgroundColor: 'var(--wh-surface-raised)',
                        border: '1px solid var(--wh-border)',
                        borderRadius: 'var(--wh-radius-control)',
                        color: '#f0b87a',
                      }}
                    >
                      {themeResolution.warnings.map((w, idx) => (
                        <div key={idx}>{w}</div>
                      ))}
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : null}

          {tab === 'nav-motion' ? (
            <div className="space-y-6">
              <div>
                <h2
                  className="mb-3 text-sm font-medium"
                  style={{ fontFamily: 'var(--wh-font-body)', color: 'var(--wh-text-primary)' }}
                >
                  Patrón de navegación (Creative Navigation)
                </h2>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {NAV_PRESET_OPTIONS.map((opt) => {
                    const selected = draft.nav.preset === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            nav: { ...draft.nav, preset: opt.id },
                          })
                        }
                        className="flex flex-col items-start p-3.5 text-left"
                        style={{
                          backgroundColor: 'var(--wh-surface)',
                          border: `1px solid ${selected ? 'var(--wh-accent)' : 'var(--wh-border)'}`,
                          borderRadius: 'var(--wh-radius-card)',
                        }}
                      >
                        <span className="text-sm font-medium" style={{ color: 'var(--wh-text-primary)' }}>
                          {opt.label}
                        </span>
                        <span className="mt-1 text-xs" style={{ color: 'var(--wh-text-muted)' }}>
                          {opt.summary}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div
                className="space-y-4 p-4"
                style={{
                  backgroundColor: 'var(--wh-surface)',
                  border: '1px solid var(--wh-border)',
                  borderRadius: 'var(--wh-radius-card)',
                }}
              >
                <div>
                  <label
                    htmlFor="nav-brand-label"
                    className="mb-1 block text-xs"
                    style={{ color: 'var(--wh-text-secondary)' }}
                  >
                    Marca en barra superior
                  </label>
                  <input
                    id="nav-brand-label"
                    type="text"
                    value={draft.nav.brandLabel}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        nav: { ...draft.nav, brandLabel: e.target.value },
                      })
                    }
                    className="wh-target w-full px-3 text-sm"
                    style={inputStyle}
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:items-end">
                  <label
                    className="flex cursor-pointer items-center gap-2 py-2 text-sm"
                    style={{ color: 'var(--wh-text-secondary)' }}
                  >
                    <input
                      type="checkbox"
                      checked={draft.nav.hideOnScroll ?? true}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          nav: { ...draft.nav, hideOnScroll: e.target.checked },
                        })
                      }
                    />
                    <span>Ocultar barra al hacer scroll</span>
                  </label>

                  <div>
                    <label
                      htmlFor="nav-hide-scroll-margin"
                      className="mb-1 block text-xs"
                      style={{ color: 'var(--wh-text-secondary)' }}
                    >
                      Margen de scroll para ocultar (px)
                    </label>
                    <input
                      id="nav-hide-scroll-margin"
                      type="number"
                      min={0}
                      max={600}
                      step={10}
                      disabled={!(draft.nav.hideOnScroll ?? true)}
                      value={draft.nav.hideScrollMargin ?? 80}
                      onChange={(e) => {
                        const raw = Number(e.target.value);
                        const clamped = Number.isFinite(raw)
                          ? Math.min(600, Math.max(0, Math.round(raw)))
                          : 80;
                        setDraft({
                          ...draft,
                          nav: { ...draft.nav, hideScrollMargin: clamped },
                        });
                      }}
                      className="wh-target w-full px-3 text-sm disabled:opacity-50"
                      style={inputStyle}
                    />
                  </div>
                </div>

                {/* Botón de acción principal (CTA) */}
                <div
                  className="space-y-3 pt-3"
                  style={{ borderTop: '1px solid var(--wh-border)' }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium" style={{ color: 'var(--wh-text-primary)' }}>
                      Botón destacado en barra (CTA)
                    </span>
                    <label
                      className="flex cursor-pointer items-center gap-2 text-xs"
                      style={{ color: 'var(--wh-text-secondary)' }}
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(draft.nav.cta)}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            nav: {
                              ...draft.nav,
                              cta: e.target.checked
                                ? draft.nav.cta ?? { label: 'Contacto', href: '#contacto' }
                                : undefined,
                            },
                          })
                        }
                      />
                      <span>Mostrar botón</span>
                    </label>
                  </div>

                  {draft.nav.cta ? (
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor="nav-cta-label"
                            className="mb-1 block text-xs"
                            style={{ color: 'var(--wh-text-secondary)' }}
                          >
                            Texto del botón
                          </label>
                          <input
                            id="nav-cta-label"
                            type="text"
                            maxLength={40}
                            value={draft.nav.cta.label}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                nav: {
                                  ...draft.nav,
                                  cta: {
                                    label: e.target.value,
                                    href: draft.nav.cta?.href ?? '#contacto',
                                  },
                                },
                              })
                            }
                            className="wh-target w-full px-3 text-sm"
                            style={inputStyle}
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="nav-cta-page"
                            className="mb-1 block text-xs"
                            style={{ color: 'var(--wh-text-secondary)' }}
                          >
                            Enlazar a página existente
                          </label>
                          <select
                            id="nav-cta-page"
                            value={
                              pages.some((p) => (p.slug === '' ? '/' : `/${p.slug}`) === draft.nav.cta?.href)
                                ? draft.nav.cta?.href
                                : '__custom__'
                            }
                            onChange={(e) => {
                              const val = e.target.value;
                              if (val === '__custom__') return;
                              setDraft({
                                ...draft,
                                nav: {
                                  ...draft.nav,
                                  cta: {
                                    label: draft.nav.cta?.label ?? 'Contacto',
                                    href: val,
                                  },
                                },
                              });
                            }}
                            className="wh-target w-full px-3 text-sm"
                            style={inputStyle}
                          >
                            <option value="__custom__">URL o ancla personalizada</option>
                            {pages.map((p) => {
                              const path = p.slug === '' ? '/' : `/${p.slug}`;
                              return (
                                <option key={p.id} value={path}>
                                  {p.title} ({path}){p.status === 'draft' ? ' — borrador' : ''}
                                </option>
                              );
                            })}
                          </select>
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="nav-cta-href"
                          className="mb-1 block text-xs"
                          style={{ color: 'var(--wh-text-secondary)' }}
                        >
                          Destino (URL, ruta o ancla)
                        </label>
                        <input
                          id="nav-cta-href"
                          type="text"
                          placeholder="/contacto, #contacto, mailto:hola@estudio.com"
                          value={draft.nav.cta.href}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              nav: {
                                ...draft.nav,
                                cta: {
                                  label: draft.nav.cta?.label ?? 'Contacto',
                                  href: e.target.value,
                                },
                              },
                            })
                          }
                          className="wh-target w-full px-3 text-sm"
                          style={inputStyle}
                        />
                      </div>
                    </div>
                  ) : null}
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs" style={{ color: 'var(--wh-text-secondary)' }}>
                      Enlaces de navegación
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          nav: {
                            ...draft.nav,
                            links: [
                              ...draft.nav.links,
                              { label: 'Nueva ruta', href: '/nueva', previewSummary: '' },
                            ],
                          },
                        })
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs"
                      style={{
                        backgroundColor: 'var(--wh-surface-raised)',
                        border: '1px solid var(--wh-border)',
                        borderRadius: 'var(--wh-radius-control)',
                        color: 'var(--wh-text-primary)',
                      }}
                    >
                      <Plus size={14} strokeWidth={1.5} />
                      <span>Añadir enlace</span>
                    </button>
                  </div>

                  <div className="space-y-2">
                    {draft.nav.links.map((link, idx) => (
                      <div key={idx} className="grid grid-cols-[1fr_1fr_auto] gap-2">
                        <input
                          type="text"
                          aria-label={`Etiqueta enlace ${idx + 1}`}
                          value={link.label}
                          onChange={(e) => {
                            const nextLinks = draft.nav.links.map((l, i) =>
                              i === idx ? { ...l, label: e.target.value } : l
                            );
                            setDraft({ ...draft, nav: { ...draft.nav, links: nextLinks } });
                          }}
                          className="wh-target px-3 text-sm"
                          style={inputStyle}
                        />
                        <input
                          type="text"
                          aria-label={`URL enlace ${idx + 1}`}
                          value={link.href}
                          onChange={(e) => {
                            const nextLinks = draft.nav.links.map((l, i) =>
                              i === idx ? { ...l, href: e.target.value } : l
                            );
                            setDraft({ ...draft, nav: { ...draft.nav, links: nextLinks } });
                          }}
                          className="wh-target px-3 text-sm"
                          style={inputStyle}
                        />
                        <button
                          type="button"
                          aria-label={`Eliminar enlace ${idx + 1}`}
                          onClick={() =>
                            setDraft({
                              ...draft,
                              nav: {
                                ...draft.nav,
                                links: draft.nav.links.filter((_, i) => i !== idx),
                              },
                            })
                          }
                          className="wh-target px-2.5"
                          style={{ color: 'var(--wh-text-muted)' }}
                        >
                          <Trash2 size={15} strokeWidth={1.5} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Microinteracciones y ritmo */}
              <div
                className="space-y-4 p-4"
                style={{
                  backgroundColor: 'var(--wh-surface)',
                  border: '1px solid var(--wh-border)',
                  borderRadius: 'var(--wh-radius-card)',
                }}
              >
                <div className="text-sm font-medium" style={{ color: 'var(--wh-text-primary)' }}>
                  Motor de animación y microinteracciones
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="motion-pace"
                      className="mb-1 block text-xs"
                      style={{ color: 'var(--wh-text-secondary)' }}
                    >
                      Ritmo (Pace)
                    </label>
                    <select
                      id="motion-pace"
                      value={draft.motion.pace}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          motion: { ...draft.motion, pace: e.target.value as MotionPace },
                        })
                      }
                      className="wh-target w-full px-3 text-sm"
                      style={inputStyle}
                    >
                      <option value="snappy">Snappy (100–160ms)</option>
                      <option value="editorial">Editorial (240–300ms)</option>
                      <option value="still">Still (sin animación)</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="motion-reveal"
                      className="mb-1 block text-xs"
                      style={{ color: 'var(--wh-text-secondary)' }}
                    >
                      Revelado de bloques
                    </label>
                    <select
                      id="motion-reveal"
                      value={draft.motion.reveal}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          motion: { ...draft.motion, reveal: e.target.value as RevealStyle },
                        })
                      }
                      className="wh-target w-full px-3 text-sm"
                      style={inputStyle}
                    >
                      <option value="mask-wipe">Máscara direccional (Mask Wipe)</option>
                      <option value="subtle-fade">Desvanecimiento sutil</option>
                      <option value="none">Sin revelado</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {(
                    [
                      { key: 'pulseConfirm', label: 'Pulse to Confirm en acciones' },
                      { key: 'iconBlurSwap', label: 'Crossfade de íconos con blur' },
                      { key: 'sharedElement', label: 'Shared Element en galerías' },
                      { key: 'rubberBand', label: 'Física elástica en bordes' },
                      { key: 'scrollSnap', label: 'Scroll Snap en carruseles' },
                    ] as const
                  ).map(({ key, label }) => (
                    <label
                      key={key}
                      className="flex cursor-pointer items-center gap-2 py-1 text-sm"
                      style={{ color: 'var(--wh-text-secondary)' }}
                    >
                      <input
                        type="checkbox"
                        checked={draft.motion[key]}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            motion: { ...draft.motion, [key]: e.target.checked },
                          })
                        }
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          ) : null}

          {tab === 'identity' ? (
            <div
              className="max-w-2xl space-y-4 p-5"
              style={{
                backgroundColor: 'var(--wh-surface)',
                border: '1px solid var(--wh-border)',
                borderRadius: 'var(--wh-radius-card)',
              }}
            >
              <div>
                <label
                  htmlFor="site-name"
                  className="mb-1 block text-xs"
                  style={{ color: 'var(--wh-text-secondary)' }}
                >
                  Nombre del sitio
                </label>
                <input
                  id="site-name"
                  type="text"
                  value={draft.siteName}
                  onChange={(e) => setDraft({ ...draft, siteName: e.target.value })}
                  className="wh-target w-full px-3 text-sm"
                  style={inputStyle}
                />
              </div>

              <div>
                <label
                  htmlFor="site-tagline"
                  className="mb-1 block text-xs"
                  style={{ color: 'var(--wh-text-secondary)' }}
                >
                  Descripción general (Tagline)
                </label>
                <textarea
                  id="site-tagline"
                  rows={2}
                  value={draft.tagline}
                  onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
                  className="w-full px-3 py-2 text-sm"
                  style={inputStyle}
                />
              </div>

              <div>
                <label
                  htmlFor="site-base-url"
                  className="mb-1 block text-xs"
                  style={{ color: 'var(--wh-text-secondary)' }}
                >
                  URL base (dominio propio)
                </label>
                <input
                  id="site-base-url"
                  type="url"
                  value={draft.baseUrl}
                  onChange={(e) => setDraft({ ...draft, baseUrl: e.target.value })}
                  placeholder="https://midominio.com"
                  className="wh-target w-full px-3 text-sm"
                  style={inputStyle}
                />
              </div>

              <div>
                <label
                  htmlFor="footer-note"
                  className="mb-1 block text-xs"
                  style={{ color: 'var(--wh-text-secondary)' }}
                >
                  Nota del pie de página
                </label>
                <input
                  id="footer-note"
                  type="text"
                  value={draft.footer.note}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      footer: { ...draft.footer, note: e.target.value },
                    })
                  }
                  className="wh-target w-full px-3 text-sm"
                  style={inputStyle}
                />
              </div>
            </div>
          ) : null}

          {tab === 'portability' ? (
            <div
              className="max-w-2xl space-y-5 p-5"
              style={{
                backgroundColor: 'var(--wh-surface)',
                border: '1px solid var(--wh-border)',
                borderRadius: 'var(--wh-radius-card)',
              }}
            >
              <div>
                <h2
                  className="text-base font-medium"
                  style={{ fontFamily: 'var(--wh-font-body)', color: 'var(--wh-text-primary)' }}
                >
                  Exportar e importar snapshot
                </h2>
                <p className="mt-1 text-sm" style={{ color: 'var(--wh-text-secondary)' }}>
                  Descarga todo el contenido y diseño como <code>site-export.json</code> o restaura
                  un respaldo entre servidor y GitHub Pages.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="wh-target inline-flex items-center gap-2 px-4 text-sm font-medium"
                  style={{
                    backgroundColor: 'var(--wh-accent)',
                    color: 'var(--wh-accent-text)',
                    borderRadius: 'var(--wh-radius-control)',
                  }}
                >
                  <Download size={16} strokeWidth={1.5} />
                  <span>Exportar site-export.json</span>
                </button>

                <label
                  className="wh-target inline-flex cursor-pointer items-center gap-2 px-4 text-sm"
                  style={{
                    backgroundColor: 'var(--wh-surface-raised)',
                    border: '1px solid var(--wh-border)',
                    borderRadius: 'var(--wh-radius-control)',
                    color: 'var(--wh-text-primary)',
                  }}
                >
                  <Upload size={16} strokeWidth={1.5} />
                  <span>{importing ? 'Importando...' : 'Importar JSON'}</span>
                  <input
                    type="file"
                    accept="application/json,.json"
                    disabled={importing}
                    onChange={(e) => handleImportJson(e.target.files?.[0])}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>
          ) : null}
        </div>

        {/* Vista previa en vivo (Tema × Nav × Motion) */}
        {tab === 'theme' || tab === 'nav-motion' ? (
          <div className="xl:col-span-6">
            <div className="mb-2 flex items-center justify-between text-xs" style={{ color: 'var(--wh-text-muted)' }}>
              <span>Vista previa en vivo</span>
              <span style={{ fontFamily: 'var(--wh-font-mono)' }}>
                {draft.theme.preset} · {draft.nav.preset} · {draft.motion.pace}
              </span>
            </div>
            <div
              className="overflow-hidden shadow-lg"
              style={{
                border: '1px solid var(--wh-border)',
                borderRadius: 'var(--wh-radius-panel)',
              }}
            >
              <PublicSiteShell config={draft}>
                <heroModule.Component
                  blockId="settings-preview-hero"
                  isPreview
                  props={{
                    ...heroModule.schema.defaultProps,
                    headline: draft.siteName || 'WebAppHub Studio',
                    subtitle: draft.tagline,
                  }}
                />
              </PublicSiteShell>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
