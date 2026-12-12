import React from 'react';
import type { ModuleDefinition } from '@/modules/types';
import { renderEditorialMarkdown } from '@/modules/utils/markdown';

export interface RichTextProps extends Record<string, unknown> {
  title: string;
  content: string;
  measure: 'narrow' | 'normal';
}

function RichTextComponent({ props }: { props: RichTextProps }) {
  const rawBody =
    props.content ||
    (typeof (props as Record<string, unknown>).body === 'string'
      ? String((props as Record<string, unknown>).body)
      : '');
  const maxWidthClass = props.measure === 'normal' ? 'max-w-[80ch]' : 'max-w-[65ch]';

  return (
    <section className="py-12">
      <div className="wh-container">
        <article className={maxWidthClass}>
          {props.title ? (
            <h2
              className="mb-6 text-3xl leading-tight tracking-tight"
              style={{
                fontFamily: 'var(--wh-font-display)',
                color: 'var(--wh-text-primary)',
              }}
            >
              {props.title}
            </h2>
          ) : null}
          <div>{renderEditorialMarkdown(rawBody)}</div>
        </article>
      </div>
    </section>
  );
}

export const richTextModule: ModuleDefinition<RichTextProps> = {
  meta: {
    type: 'rich-text',
    label: 'Texto editorial',
    category: 'content',
    icon: 'FileText',
    description: 'Artículo o case study en Markdown con medida tipográfica cuidada.',
  },
  schema: {
    fields: [
      { key: 'title', label: 'Título de sección', type: 'text' },
      { key: 'content', label: 'Contenido (Markdown)', type: 'markdown', required: true },
      {
        key: 'measure',
        label: 'Ancho de lectura',
        type: 'select',
        options: [
          { label: 'Estrecho (65ch)', value: 'narrow' },
          { label: 'Normal (80ch)', value: 'normal' },
        ],
      },
    ],
    defaultProps: {
      title: 'Notas del proyecto',
      content:
        'Describe el contexto del trabajo, las decisiones tomadas y los resultados comprobados.\n\n- Enfoque claro y directo\n- Sin relleno decorativo',
      measure: 'narrow',
    },
  },
  Component: RichTextComponent,
};
