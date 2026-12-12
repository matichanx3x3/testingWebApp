import React from 'react';
import type { BlockInstance } from '@/lib/schema/types';
import { getModule, resolveBlockProps } from '@/modules/registry';
import { Reveal } from '@/design-system/motion/Reveal';

export interface BlockRendererProps {
  blocks: BlockInstance[];
  isPreview?: boolean;
}

export function BlockRenderer({ blocks, isPreview = false }: BlockRendererProps) {
  const visibleBlocks = blocks.filter((b) => b.visible !== false);

  return (
    <>
      {visibleBlocks.map((block, index) => {
        const mod = getModule(block.type);
        if (!mod) {
          if (!isPreview) return null;
          return (
            <div
              key={block.id}
              className="wh-container my-6"
            >
              <div
                className="p-4 text-sm"
                style={{
                  backgroundColor: 'var(--wh-surface)',
                  border: '1px solid var(--wh-border)',
                  borderRadius: 'var(--wh-radius-control)',
                  color: 'var(--wh-text-muted)',
                }}
              >
                Módulo no registrado: <code>{block.type}</code>
              </div>
            </div>
          );
        }

        const resolvedProps = resolveBlockProps(mod, block.props);
        const Component = mod.Component;
        const rendered = (
          <Component
            key={block.id}
            blockId={block.id}
            props={resolvedProps}
            isPreview={isPreview}
          />
        );

        // El primer bloque hero renderiza sin Reveal para proteger LCP above-the-fold
        if (index === 0 && block.type === 'hero') {
          return rendered;
        }

        return (
          <Reveal key={block.id} delay={Math.min(index, 4) * 0.04}>
            <Component
              blockId={block.id}
              props={resolvedProps}
              isPreview={isPreview}
            />
          </Reveal>
        );
      })}
    </>
  );
}
