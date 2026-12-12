import React from 'react';
import type { ModuleDefinition } from '@/modules/types';
import { sanitizeHref, withBasePath } from '@/modules/utils/safe-url';

export interface HeroProps extends Record<string, unknown> {
  headline: string;
  subtitle: string;
  primaryCtaLabel: string;
  primaryCtaHref: string;
  secondaryCtaLabel: string;
  secondaryCtaHref: string;
  imageUrl: string;
  imageAlt: string;
  layout: 'split' | 'left' | 'center';
}

function HeroComponent({ props }: { props: HeroProps }) {
  const hasImage = Boolean(props.imageUrl && props.imageUrl.trim());
  const effectiveLayout = props.layout === 'split' && !hasImage ? 'left' : props.layout;
  const isCentered = effectiveLayout === 'center';
  const hasPrimary = Boolean(props.primaryCtaLabel?.trim());
  const hasSecondary = Boolean(props.secondaryCtaLabel?.trim());

  return (
    <section className="py-16 md:py-24">
      <div className="wh-container">
        <div
          className={
            effectiveLayout === 'split'
              ? 'grid grid-cols-1 items-center gap-10 lg:grid-cols-12'
              : isCentered
                ? 'mx-auto max-w-3xl text-center'
                : 'max-w-3xl text-left'
          }
        >
          <div className={effectiveLayout === 'split' ? 'lg:col-span-6' : undefined}>
            <h1
              className="text-4xl leading-[1.08] tracking-tight sm:text-5xl md:text-6xl"
              style={{
                fontFamily: 'var(--wh-font-display)',
                color: 'var(--wh-text-primary)',
              }}
            >
              {props.headline}
            </h1>

            {props.subtitle ? (
              <p
                className={`mt-5 text-lg leading-relaxed ${isCentered ? 'mx-auto max-w-2xl' : 'max-w-xl'}`}
                style={{ color: 'var(--wh-text-secondary)' }}
              >
                {props.subtitle}
              </p>
            ) : null}

            {hasPrimary || hasSecondary ? (
              <div
                className={`mt-8 flex flex-wrap items-center gap-3 ${
                  isCentered ? 'justify-center' : 'justify-start'
                }`}
              >
                {hasPrimary ? (
                  <a
                    href={sanitizeHref(props.primaryCtaHref, '#')}
                    style={{
                      backgroundColor: 'var(--wh-accent)',
                      color: 'var(--wh-accent-text)',
                      borderRadius: 'var(--wh-radius-control)',
                    }}
                    className="wh-target inline-flex items-center justify-center px-5 py-2.5 text-sm font-medium transition-opacity hover:opacity-90"
                  >
                    {props.primaryCtaLabel}
                  </a>
                ) : null}

                {hasSecondary ? (
                  <a
                    href={sanitizeHref(props.secondaryCtaHref, '#')}
                    style={{
                      backgroundColor: 'var(--wh-surface)',
                      color: 'var(--wh-text-primary)',
                      border: '1px solid var(--wh-border)',
                      borderRadius: 'var(--wh-radius-control)',
                    }}
                    className="wh-target inline-flex items-center justify-center px-5 py-2.5 text-sm font-medium transition-colors hover:opacity-85"
                  >
                    {props.secondaryCtaLabel}
                  </a>
                ) : null}
              </div>
            ) : null}
          </div>

          {hasImage ? (
            <div
              className={
                effectiveLayout === 'split' ? 'lg:col-span-6' : 'mt-10'
              }
            >
              <div
                className="aspect-[4/3] w-full overflow-hidden"
                style={{
                  backgroundColor: 'var(--wh-surface)',
                  border: '1px solid var(--wh-border)',
                  borderRadius: 'var(--wh-radius-card)',
                }}
              >
                <img
                  src={withBasePath(props.imageUrl)}
                  alt={props.imageAlt || props.headline}
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

export const heroModule: ModuleDefinition<HeroProps> = {
  meta: {
    type: 'hero',
    label: 'Hero',
    category: 'layout',
    icon: 'LayoutTemplate',
    description: 'Encabezado principal con titular, resumen, imagen opcional y hasta 2 acciones.',
  },
  schema: {
    fields: [
      { key: 'headline', label: 'Titular', type: 'text', required: true },
      { key: 'subtitle', label: 'Subtítulo', type: 'textarea' },
      { key: 'primaryCtaLabel', label: 'Texto acción principal', type: 'text' },
      { key: 'primaryCtaHref', label: 'Enlace acción principal', type: 'url' },
      { key: 'secondaryCtaLabel', label: 'Texto acción secundaria', type: 'text' },
      { key: 'secondaryCtaHref', label: 'Enlace acción secundaria', type: 'url' },
      { key: 'imageUrl', label: 'Imagen principal', type: 'image' },
      { key: 'imageAlt', label: 'Texto alternativo de imagen', type: 'text' },
      {
        key: 'layout',
        label: 'Composición',
        type: 'select',
        options: [
          { label: 'Dividido (Split)', value: 'split' },
          { label: 'Alineado a la izquierda', value: 'left' },
          { label: 'Centrado', value: 'center' },
        ],
      },
    ],
    defaultProps: {
      headline: 'Diseño editorial bajo control',
      subtitle:
        'Bloques estructurados, navegación componible y despliegue dual sin dependencias ocultas.',
      primaryCtaLabel: 'Ver proyectos',
      primaryCtaHref: '/proyectos',
      secondaryCtaLabel: '',
      secondaryCtaHref: '',
      imageUrl: '',
      imageAlt: '',
      layout: 'split',
    },
  },
  Component: HeroComponent,
};
