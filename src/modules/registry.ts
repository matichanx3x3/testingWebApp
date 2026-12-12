import type { BlockInstance } from '@/lib/schema/types';
import type { ModuleDefinition } from './types';
import { heroModule } from './builtin/hero';
import { richTextModule } from './builtin/rich-text';
import { galleryModule } from './builtin/gallery';
import { projectGridModule } from './builtin/project-grid';
import { mediaEmbedModule } from './builtin/media-embed';
import { contactCtaModule } from './builtin/contact-cta';
import { customEmbedModule } from './builtin/custom-embed';
import { interactiveCompareModule } from './custom/interactive-compare';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const MODULES_LIST: ModuleDefinition<any>[] = [
  heroModule,
  richTextModule,
  galleryModule,
  projectGridModule,
  mediaEmbedModule,
  contactCtaModule,
  customEmbedModule,
  interactiveCompareModule,
];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const MODULE_REGISTRY: Record<string, ModuleDefinition<any>> = Object.fromEntries(
  MODULES_LIST.map((mod) => [mod.meta.type, mod])
);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function listModules(): ModuleDefinition<any>[] {
  return MODULES_LIST;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function getModule(type: string): ModuleDefinition<any> | null {
  return MODULE_REGISTRY[type] ?? null;
}

export function resolveBlockProps<TProps extends Record<string, unknown>>(
  definition: ModuleDefinition<TProps>,
  rawProps: Record<string, unknown> | undefined
): TProps {
  const merged: Record<string, unknown> = { ...definition.schema.defaultProps };
  if (rawProps) {
    for (const [key, val] of Object.entries(rawProps)) {
      if (val !== undefined) {
        merged[key] = val;
      }
    }
  }
  return merged as TProps;
}

export function createBlockInstance(type: string): BlockInstance {
  const mod = getModule(type);
  if (!mod) {
    throw new Error(`Módulo desconocido: ${type}`);
  }
  const suffix =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);

  return {
    id: `${type}-${suffix}`,
    type,
    visible: true,
    props: structuredClone(mod.schema.defaultProps),
  };
}
