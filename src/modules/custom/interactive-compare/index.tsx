import type { ModuleDefinition } from '@/modules/types';
import {
  InteractiveCompareView,
  type InteractiveCompareProps,
} from './InteractiveCompareView';

export type { InteractiveCompareProps };

export const interactiveCompareModule: ModuleDefinition<InteractiveCompareProps> = {
  meta: {
    type: 'interactive-compare',
    label: 'Comparador Antes / Después',
    category: 'experimental',
    icon: 'Columns2',
    description: 'Módulo custom interactivo con recorte en GPU y control por teclado.',
  },
  schema: {
    fields: [
      { key: 'title', label: 'Título', type: 'text' },
      { key: 'beforeLabel', label: 'Etiqueta izquierda (Antes)', type: 'text' },
      { key: 'afterLabel', label: 'Etiqueta derecha (Después)', type: 'text' },
      { key: 'beforeImage', label: 'Imagen Antes', type: 'image' },
      { key: 'afterImage', label: 'Imagen Después', type: 'image' },
      { key: 'initialSplit', label: 'Posición inicial (0–100)', type: 'text', advanced: true },
    ],
    defaultProps: {
      title: 'Comparativa visual',
      beforeLabel: 'Antes',
      afterLabel: 'Después',
      beforeImage: '',
      afterImage: '',
      initialSplit: 50,
    },
  },
  Component: InteractiveCompareView,
};
