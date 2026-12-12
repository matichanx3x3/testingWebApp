'use client';

import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import type { MediaItem } from '@/lib/schema/types';
import { MediaManager } from './MediaManager';

export interface MediaPickerModalProps {
  open: boolean;
  onClose: () => void;
  onSelect: (item: MediaItem) => void;
}

export function MediaPickerModal({ open, onClose, onSelect }: MediaPickerModalProps) {
  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Seleccionar medio"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[85vh] w-full max-w-4xl flex-col overflow-hidden"
        style={{
          backgroundColor: 'var(--wh-bg)',
          border: '1px solid var(--wh-border)',
          borderRadius: 'var(--wh-radius-panel)',
        }}
      >
        <div
          className="flex items-center justify-between px-5 py-3"
          style={{ borderBottom: '1px solid var(--wh-border)' }}
        >
          <h2
            className="text-base font-medium"
            style={{ fontFamily: 'var(--wh-font-body)', color: 'var(--wh-text-primary)' }}
          >
            Biblioteca de medios
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar biblioteca de medios"
            className="wh-target inline-flex items-center justify-center"
            style={{ color: 'var(--wh-text-secondary)' }}
          >
            <X size={18} strokeWidth={1.5} />
          </button>
        </div>

        <div className="overflow-y-auto p-5">
          <MediaManager
            onSelect={(item) => {
              onSelect(item);
              onClose();
            }}
          />
        </div>
      </div>
    </div>
  );
}
