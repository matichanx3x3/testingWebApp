'use client';

import React, { useCallback, useEffect, useId, useState } from 'react';
import { Check, Copy, Trash2, Upload } from 'lucide-react';
import type { MediaItem } from '@/lib/schema/types';
import { IconSwap } from '@/design-system/motion/IconSwap';
import { withBasePath } from '@/modules/utils/safe-url';
import { useAdmin } from './AdminProvider';

export interface MediaManagerProps {
  onSelect?: (item: MediaItem) => void;
}

export function MediaManager({ onSelect }: MediaManagerProps) {
  const { store, pushToast } = useAdmin();
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [altText, setAltText] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const fileInputId = useId();
  const altInputId = useId();

  const loadMedia = useCallback(async () => {
    setLoading(true);
    try {
      const list = await store.listMedia();
      setItems(list);
    } catch (err) {
      pushToast({
        tone: 'error',
        message: err instanceof Error ? err.message : 'No se pudieron cargar los medios',
      });
    } finally {
      setLoading(false);
    }
  }, [store, pushToast]);

  useEffect(() => {
    loadMedia();
  }, [loadMedia]);

  async function handleFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    setUploading(true);
    try {
      for (const file of Array.from(fileList)) {
        const uploaded = await store.uploadMedia(file, altText.trim());
        setItems((prev) => [uploaded, ...prev]);
      }
      setAltText('');
      pushToast({ message: 'Archivo subido' });
    } catch (err) {
      pushToast({
        tone: 'error',
        message: err instanceof Error ? err.message : 'Error al subir archivo',
      });
    } finally {
      setUploading(false);
    }
  }

  async function handleCopyUrl(item: MediaItem) {
    try {
      await navigator.clipboard?.writeText(item.url);
      setCopiedId(item.id);
      window.setTimeout(() => setCopiedId((prev) => (prev === item.id ? null : prev)), 1500);
    } catch {
      pushToast({ tone: 'error', message: 'No se pudo copiar al portapapeles' });
    }
  }

  async function handleDelete(item: MediaItem) {
    const previous = items;
    setItems((prev) => prev.filter((m) => m.id !== item.id));
    try {
      await store.deleteMedia(item.id);
      pushToast({ message: 'Archivo eliminado' });
    } catch (err) {
      setItems(previous);
      pushToast({
        tone: 'error',
        message: err instanceof Error ? err.message : 'No se pudo eliminar el archivo',
      });
    }
  }

  return (
    <div className={onSelect ? '' : 'p-6 md:p-8'}>
      {!onSelect ? (
        <div className="mb-6">
          <h1
            className="text-2xl font-medium tracking-tight"
            style={{ fontFamily: 'var(--wh-font-body)', color: 'var(--wh-text-primary)' }}
          >
            Medios
          </h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--wh-text-secondary)' }}>
            Sube imágenes y vídeos para reutilizarlos en cualquier bloque.
          </p>
        </div>
      ) : null}

      {/* Zona de carga */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          handleFiles(e.dataTransfer.files);
        }}
        className="mb-6 p-5 transition-colors"
        style={{
          backgroundColor: dragOver ? 'var(--wh-surface-raised)' : 'var(--wh-surface)',
          border: `1px dashed ${dragOver ? 'var(--wh-accent)' : 'var(--wh-border)'}`,
          borderRadius: 'var(--wh-radius-card)',
        }}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label
              htmlFor={altInputId}
              className="mb-1.5 block text-xs"
              style={{ color: 'var(--wh-text-secondary)' }}
            >
              Texto alternativo (opcional)
            </label>
            <input
              id={altInputId}
              type="text"
              value={altText}
              onChange={(e) => setAltText(e.target.value)}
              placeholder="Descripción breve para accesibilidad"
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
            htmlFor={fileInputId}
            className="wh-target inline-flex cursor-pointer items-center justify-center gap-2 px-4 text-sm font-medium transition-opacity hover:opacity-90"
            style={{
              backgroundColor: 'var(--wh-accent)',
              color: 'var(--wh-accent-text)',
              borderRadius: 'var(--wh-radius-control)',
            }}
          >
            <Upload size={16} strokeWidth={1.5} />
            <span>{uploading ? 'Subiendo...' : 'Subir archivo'}</span>
            <input
              id={fileInputId}
              type="file"
              accept="image/*,video/mp4,video/webm"
              multiple
              disabled={uploading}
              onChange={(e) => handleFiles(e.target.files)}
              className="sr-only"
            />
          </label>
        </div>
        <p className="mt-2 text-xs" style={{ color: 'var(--wh-text-muted)' }}>
          Arrastra archivos aquí o pulsa para seleccionar.
        </p>
      </div>

      {/* Cuadrícula de medios */}
      {loading ? (
        <div className="wh-grid-safe">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="aspect-[4/3] animate-pulse"
              style={{
                backgroundColor: 'var(--wh-surface)',
                borderRadius: 'var(--wh-radius-card)',
              }}
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div
          className="p-8 text-sm"
          style={{
            backgroundColor: 'var(--wh-surface)',
            border: '1px solid var(--wh-border)',
            borderRadius: 'var(--wh-radius-card)',
            color: 'var(--wh-text-muted)',
          }}
        >
          No hay archivos subidos todavía.
        </div>
      ) : (
        <div className="wh-grid-safe">
          {items.map((item) => {
            const isVideo = item.mimeType.startsWith('video/');
            return (
              <div
                key={item.id}
                className="flex flex-col overflow-hidden"
                style={{
                  backgroundColor: 'var(--wh-surface)',
                  border: '1px solid var(--wh-border)',
                  borderRadius: 'var(--wh-radius-card)',
                }}
              >
                <div
                  className="aspect-[4/3] w-full overflow-hidden"
                  style={{ backgroundColor: 'var(--wh-surface-raised)' }}
                >
                  {isVideo ? (
                    <video src={withBasePath(item.url)} className="h-full w-full object-cover" muted />
                  ) : (
                    <img
                      src={withBasePath(item.url)}
                      alt={item.altText || item.filename}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>

                <div className="flex flex-1 flex-col justify-between gap-3 p-3">
                  <div>
                    <div
                      className="truncate text-sm font-medium"
                      style={{ color: 'var(--wh-text-primary)' }}
                    >
                      {item.filename}
                    </div>
                    <div
                      className="wh-tabular mt-0.5 text-xs"
                      style={{ fontFamily: 'var(--wh-font-mono)', color: 'var(--wh-text-muted)' }}
                    >
                      {item.width > 0 && item.height > 0
                        ? `${item.width} × ${item.height}`
                        : item.mimeType}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    {onSelect ? (
                      <button
                        type="button"
                        onClick={() => onSelect(item)}
                        className="wh-target flex-1 px-3 text-xs font-medium"
                        style={{
                          backgroundColor: 'var(--wh-accent)',
                          color: 'var(--wh-accent-text)',
                          borderRadius: 'var(--wh-radius-control)',
                        }}
                      >
                        Usar archivo
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleCopyUrl(item)}
                        className="wh-target inline-flex items-center gap-1.5 px-3 text-xs"
                        style={{
                          backgroundColor: 'var(--wh-surface-raised)',
                          border: '1px solid var(--wh-border)',
                          borderRadius: 'var(--wh-radius-control)',
                          color: 'var(--wh-text-primary)',
                        }}
                      >
                        <IconSwap activeKey={copiedId === item.id ? 'copied' : 'copy'}>
                          {copiedId === item.id ? (
                            <Check size={14} strokeWidth={1.5} />
                          ) : (
                            <Copy size={14} strokeWidth={1.5} />
                          )}
                        </IconSwap>
                        <span>{copiedId === item.id ? 'Copiada' : 'Copiar URL'}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      aria-label={`Eliminar ${item.filename}`}
                      className="wh-target inline-flex items-center justify-center px-3 transition-opacity hover:opacity-80"
                      style={{
                        backgroundColor: 'var(--wh-surface-raised)',
                        border: '1px solid var(--wh-border)',
                        borderRadius: 'var(--wh-radius-control)',
                        color: 'var(--wh-text-muted)',
                      }}
                    >
                      <Trash2 size={15} strokeWidth={1.5} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
