import type { ModuleDefinition } from '@/modules/types';
import {
  ContactCtaView,
  type ContactCtaProps,
  type ContactLinkItem,
} from './ContactCtaView';

export type { ContactCtaProps, ContactLinkItem };

export const contactCtaModule: ModuleDefinition<ContactCtaProps> = {
  meta: {
    type: 'contact-cta',
    label: 'Cierre y contacto',
    category: 'conversion',
    icon: 'Mail',
    description: 'Bloque de cierre con correo copiable, acción principal y enlaces externos.',
  },
  schema: {
    fields: [
      { key: 'heading', label: 'Titular', type: 'text', required: true },
      { key: 'summary', label: 'Texto de cierre', type: 'textarea' },
      { key: 'email', label: 'Correo electrónico', type: 'text' },
      { key: 'ctaLabel', label: 'Texto del botón', type: 'text' },
      { key: 'ctaHref', label: 'Enlace del botón (opcional)', type: 'url' },
      {
        key: 'links',
        label: 'Enlaces adicionales',
        type: 'list',
        itemFields: [
          { key: 'label', label: 'Etiqueta', type: 'text', required: true },
          { key: 'href', label: 'URL', type: 'url', required: true },
        ],
      },
    ],
    defaultProps: {
      heading: 'Conversemos sobre tu próximo proyecto',
      summary: 'Disponible para colaboraciones de diseño, arquitectura web y prototipos interactivos.',
      email: 'hola@ejemplo.com',
      ctaLabel: 'Escribir mensaje',
      ctaHref: '',
      links: [],
    },
  },
  Component: ContactCtaView,
};
