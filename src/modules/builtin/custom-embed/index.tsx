import React from 'react';
import type { ModuleDefinition } from '@/modules/types';

export interface CustomEmbedProps extends Record<string, unknown> {
  title: string;
  html: string;
  css: string;
  js: string;
  height: number;
}

function CustomEmbedComponent({ props }: { props: CustomEmbedProps }) {
  const numericHeight = Number(props.height);
  const clampedHeight = Number.isFinite(numericHeight)
    ? Math.min(1200, Math.max(120, Math.round(numericHeight)))
    : 360;

  const hasContent = Boolean(props.html?.trim() || props.css?.trim() || props.js?.trim());

  const safeCss = (props.css || '').replace(/<\/style/gi, '<\\/style');
  const safeJs = (props.js || '').replace(/<\/script/gi, '<\\/script');

  const srcDoc = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<style>
  html, body { margin: 0; padding: 0; font-family: system-ui, sans-serif; }
  ${safeCss}
</style>
</head>
<body>
${props.html || ''}
<script>
${safeJs}
</script>
</body>
</html>`;

  return (
    <section className="py-10">
      <div className="wh-container">
        <div
          className="overflow-hidden"
          style={{
            backgroundColor: 'var(--wh-surface)',
            border: '1px solid var(--wh-border)',
            borderRadius: 'var(--wh-radius-card)',
          }}
        >
          {hasContent ? (
            <iframe
              title={props.title || 'Experimento embebido'}
              srcDoc={srcDoc}
              sandbox="allow-scripts"
              referrerPolicy="no-referrer"
              loading="lazy"
              style={{ height: `${clampedHeight}px` }}
              className="block w-full border-0"
            />
          ) : (
            <div
              className="flex items-center justify-center p-8 text-sm"
              style={{ height: `${clampedHeight}px`, color: 'var(--wh-text-muted)' }}
            >
              Pega HTML, CSS o JavaScript en el inspector para previsualizar en sandbox.
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export const customEmbedModule: ModuleDefinition<CustomEmbedProps> = {
  meta: {
    type: 'custom-embed',
    label: 'HTML / JS en Sandbox',
    category: 'experimental',
    icon: 'Code2',
    description: 'Pieza experimental en HTML/CSS/JS aislada en un iframe con sandbox.',
  },
  schema: {
    fields: [
      { key: 'title', label: 'Título accesible del iframe', type: 'text', required: true },
      { key: 'html', label: 'HTML', type: 'textarea' },
      { key: 'css', label: 'CSS', type: 'textarea' },
      { key: 'js', label: 'JavaScript', type: 'textarea' },
      { key: 'height', label: 'Altura (px, 120–1200)', type: 'text', advanced: true },
    ],
    defaultProps: {
      title: 'Experimento embebido',
      html: '<div style="padding:24px"><h2>Canvas experimental</h2><p>Aislado en iframe sandbox.</p></div>',
      css: 'body { background: #17191c; color: #f1f2f4; }',
      js: '',
      height: 360,
    },
  },
  Component: CustomEmbedComponent,
};
