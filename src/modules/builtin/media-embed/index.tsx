import React from 'react';
import type { ModuleDefinition } from '@/modules/types';
import { resolveEmbedSource } from '@/modules/utils/safe-url';

export interface MediaEmbedProps extends Record<string, unknown> {
  title: string;
  url: string;
  caption: string;
  aspectRatio: '16/9' | '4/3' | '1/1';
}

const ASPECT_CLASS: Record<MediaEmbedProps['aspectRatio'], string> = {
  '16/9': 'aspect-video',
  '4/3': 'aspect-[4/3]',
  '1/1': 'aspect-square',
};

function MediaEmbedComponent({ props }: { props: MediaEmbedProps }) {
  const resolved = resolveEmbedSource(props.url);
  const ratioClass = ASPECT_CLASS[props.aspectRatio] ?? 'aspect-video';

  return (
    <section className="py-12">
      <div className="wh-container">
        <div className="max-w-4xl">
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
            className={`${ratioClass} w-full overflow-hidden`}
            style={{
              backgroundColor: 'var(--wh-surface)',
              border: '1px solid var(--wh-border)',
              borderRadius: 'var(--wh-radius-card)',
            }}
          >
            {resolved?.kind === 'video' ? (
              <video
                src={resolved.src}
                controls
                playsInline
                preload="metadata"
                className="h-full w-full object-cover"
              />
            ) : resolved?.kind === 'iframe' ? (
              <iframe
                src={resolved.src}
                title={props.title || 'Contenido embebido'}
                loading="lazy"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
                className="h-full w-full border-0"
              />
            ) : (
              <div
                className="flex h-full w-full items-center justify-center p-6 text-sm"
                style={{ color: 'var(--wh-text-muted)' }}
              >
                Indica una URL válida de YouTube, Vimeo o archivo MP4/WebM.
              </div>
            )}
          </div>

          {props.caption ? (
            <p className="mt-3 text-sm" style={{ color: 'var(--wh-text-muted)' }}>
              {props.caption}
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}

export const mediaEmbedModule: ModuleDefinition<MediaEmbedProps> = {
  meta: {
    type: 'media-embed',
    label: 'Media y video',
    category: 'media',
    icon: 'PlaySquare',
    description: 'Video MP4/WebM o embed responsivo de YouTube/Vimeo con proporción fija.',
  },
  schema: {
    fields: [
      { key: 'title', label: 'Título', type: 'text' },
      {
        key: 'url',
        label: 'URL de video o embed',
        type: 'url',
        placeholder: 'https://www.youtube.com/watch?v=...',
      },
      { key: 'caption', label: 'Pie descriptivo', type: 'text' },
      {
        key: 'aspectRatio',
        label: 'Relación de aspecto',
        type: 'select',
        options: [
          { label: 'Panorámica (16:9)', value: '16/9' },
          { label: 'Clásica (4:3)', value: '4/3' },
          { label: 'Cuadrada (1:1)', value: '1/1' },
        ],
      },
    ],
    defaultProps: {
      title: '',
      url: '',
      caption: '',
      aspectRatio: '16/9',
    },
  },
  Component: MediaEmbedComponent,
};
