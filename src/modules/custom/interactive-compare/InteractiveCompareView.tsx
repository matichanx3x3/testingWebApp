'use client';

import React, { useId, useState } from 'react';
import { withBasePath } from '@/modules/utils/safe-url';

export interface InteractiveCompareProps extends Record<string, unknown> {
  title: string;
  beforeLabel: string;
  afterLabel: string;
  beforeImage: string;
  afterImage: string;
  initialSplit: number;
}

export function InteractiveCompareView({ props }: { props: InteractiveCompareProps }) {
  const initial = Number(props.initialSplit);
  const clampedInitial = Number.isFinite(initial) ? Math.min(100, Math.max(0, initial)) : 50;
  const [split, setSplit] = useState<number>(clampedInitial);
  const sliderId = useId();

  return (
    <section className="py-12">
      <div className="wh-container">
        {props.title ? (
          <h2
            className="mb-4 text-2xl tracking-tight"
            style={{
              fontFamily: 'var(--wh-font-display)',
              color: 'var(--wh-text-primary)',
            }}
          >
            {props.title}
          </h2>
        ) : null}

        <div
          className="relative aspect-[16/9] w-full overflow-hidden select-none"
          style={{
            backgroundColor: 'var(--wh-surface)',
            border: '1px solid var(--wh-border)',
            borderRadius: 'var(--wh-radius-card)',
          }}
        >
          {/* Capa Después (fondo completo) */}
          {props.afterImage ? (
            <img
              src={withBasePath(props.afterImage)}
              alt={props.afterLabel || 'Después'}
              className="absolute inset-0 h-full w-full object-cover"
            />
          ) : (
            <div
              className="absolute inset-0 flex items-center justify-end pr-8 text-sm font-medium"
              style={{
                backgroundColor: 'var(--wh-surface-raised)',
                color: 'var(--wh-text-primary)',
              }}
            >
              {props.afterLabel || 'Después'}
            </div>
          )}

          {/* Capa Antes (recortada en GPU con clip-path) */}
          <div
            className="absolute inset-0"
            style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}
          >
            {props.beforeImage ? (
              <img
                src={withBasePath(props.beforeImage)}
                alt={props.beforeLabel || 'Antes'}
                className="h-full w-full object-cover"
              />
            ) : (
              <div
                className="flex h-full w-full items-center pl-8 text-sm font-medium"
                style={{
                  backgroundColor: 'var(--wh-surface)',
                  color: 'var(--wh-text-secondary)',
                }}
              >
                {props.beforeLabel || 'Antes'}
              </div>
            )}
          </div>

          {/* Línea divisoria */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 w-0.5"
            style={{
              backgroundColor: 'var(--wh-accent)',
              left: `${split}%`,
            }}
          />

          {/* Etiquetas discretas */}
          <div className="pointer-events-none absolute inset-x-4 bottom-4 flex justify-between text-xs">
            <span
              className="px-2.5 py-1"
              style={{
                backgroundColor: 'var(--wh-bg)',
                color: 'var(--wh-text-primary)',
                border: '1px solid var(--wh-border)',
                borderRadius: 'var(--wh-radius-control)',
              }}
            >
              {props.beforeLabel || 'Antes'}
            </span>
            <span
              className="px-2.5 py-1"
              style={{
                backgroundColor: 'var(--wh-bg)',
                color: 'var(--wh-text-primary)',
                border: '1px solid var(--wh-border)',
                borderRadius: 'var(--wh-radius-control)',
              }}
            >
              {props.afterLabel || 'Después'}
            </span>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-4">
          <label
            htmlFor={sliderId}
            className="wh-tabular text-sm"
            style={{ color: 'var(--wh-text-secondary)' }}
          >
            Comparar ({split}%)
          </label>
          <input
            id={sliderId}
            type="range"
            min={0}
            max={100}
            value={split}
            aria-label="Porcentaje de comparación Antes y Después"
            onChange={(e) => setSplit(Number(e.target.value))}
            className="wh-target flex-1 accent-[var(--wh-accent)]"
          />
        </div>
      </div>
    </section>
  );
}
