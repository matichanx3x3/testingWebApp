import type { ModuleDefinition } from '@/modules/types';
import { GalleryView, type GalleryItem, type GalleryProps } from './GalleryView';

export type { GalleryItem, GalleryProps };

export const galleryModule: ModuleDefinition<GalleryProps> = {
  meta: {
    type: 'gallery',
    label: 'Galería',
    category: 'media',
    icon: 'Images',
    description: 'Galería responsiva (Grid, Masonry o Carrusel) con lightbox accesible.',
  },
  schema: {
    fields: [
      { key: 'title', label: 'Título', type: 'text' },
      { key: 'caption', label: 'Descripción', type: 'textarea' },
      {
        key: 'layout',
        label: 'Disposición',
        type: 'select',
        options: [
          { label: 'Cuadrícula (Grid)', value: 'grid' },
          { label: 'Masonry', value: 'masonry' },
          { label: 'Carrusel horizontal', value: 'carousel' },
        ],
      },
      {
        key: 'items',
        label: 'Imágenes',
        type: 'gallery',
        itemFields: [
          { key: 'url', label: 'Imagen', type: 'image', required: true },
          { key: 'alt', label: 'Texto alternativo', type: 'text', required: true },
          { key: 'caption', label: 'Pie de foto', type: 'text' },
        ],
      },
    ],
    defaultProps: {
      title: 'Selección visual',
      caption: '',
      layout: 'grid',
      items: [],
    },
  },
  Component: GalleryView,
};
