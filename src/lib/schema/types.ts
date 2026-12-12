import { z } from 'zod';
import { isSafeHrefValue } from '@/modules/utils/safe-url';

export const SafeHrefSchema = z
  .string()
  .min(1)
  .refine(isSafeHrefValue, 'Enlace inválido o protocolo no permitido');

export const ThemePresetIdSchema = z.enum([
  'editorial-paper',
  'technical-graphite',
  'warm-studio',
  'custom',
]);
export type ThemePresetId = z.infer<typeof ThemePresetIdSchema>;

export const HexColorSchema = z
  .string()
  .regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, 'Color hexadecimal inválido');

export const CustomThemeOverridesSchema = z.object({
  bg: HexColorSchema.optional(),
  surface: HexColorSchema.optional(),
  surfaceRaised: HexColorSchema.optional(),
  border: z.string().min(1).optional(),
  textPrimary: HexColorSchema.optional(),
  textSecondary: HexColorSchema.optional(),
  textMuted: HexColorSchema.optional(),
  accent: HexColorSchema.optional(),
  accentText: HexColorSchema.optional(),
  fontDisplay: z.string().min(1).optional(),
  fontBody: z.string().min(1).optional(),
  radiusControl: z.number().min(0).max(24).optional(),
  radiusCard: z.number().min(0).max(32).optional(),
  containerMax: z.number().min(720).max(1600).optional(),
});
export type CustomThemeOverrides = z.infer<typeof CustomThemeOverridesSchema>;

export const ThemeConfigSchema = z.object({
  preset: ThemePresetIdSchema.default('editorial-paper'),
  custom: CustomThemeOverridesSchema.optional(),
});
export type ThemeConfig = z.infer<typeof ThemeConfigSchema>;

export const NavPresetIdSchema = z.enum([
  'minimal-pill-morph',
  'editorial-serif-drawer',
  'interactive-preview-morph',
  'page-drop',
]);
export type NavPresetId = z.infer<typeof NavPresetIdSchema>;

export const NavLinkItemSchema = z.object({
  label: z.string().min(1).max(60),
  href: SafeHrefSchema,
  previewImage: z.string().optional(),
  previewSummary: z.string().max(140).optional(),
});
export type NavLinkItem = z.infer<typeof NavLinkItemSchema>;

export const NavConfigSchema = z.object({
  preset: NavPresetIdSchema.default('minimal-pill-morph'),
  brandLabel: z.string().min(1).max(60),
  links: z.array(NavLinkItemSchema).default([]),
  cta: z
    .object({
      label: z.string().min(1).max(40),
      href: SafeHrefSchema,
    })
    .optional(),
  hideOnScroll: z.boolean().default(true),
  hideScrollMargin: z.number().min(0).max(600).default(80),
});
export type NavConfig = z.infer<typeof NavConfigSchema>;

export const MotionPaceSchema = z.enum(['snappy', 'editorial', 'still']);
export type MotionPace = z.infer<typeof MotionPaceSchema>;

export const RevealStyleSchema = z.enum(['mask-wipe', 'subtle-fade', 'none']);
export type RevealStyle = z.infer<typeof RevealStyleSchema>;

export const MotionConfigSchema = z.object({
  pace: MotionPaceSchema.default('editorial'),
  reveal: RevealStyleSchema.default('mask-wipe'),
  pulseConfirm: z.boolean().default(true),
  iconBlurSwap: z.boolean().default(true),
  sharedElement: z.boolean().default(true),
  rubberBand: z.boolean().default(true),
  scrollSnap: z.boolean().default(true),
});
export type MotionConfig = z.infer<typeof MotionConfigSchema>;

export const FooterConfigSchema = z.object({
  note: z.string().max(200).default(''),
  links: z
    .array(
      z.object({
        label: z.string().min(1).max(60),
        href: SafeHrefSchema,
      })
    )
    .default([]),
});
export type FooterConfig = z.infer<typeof FooterConfigSchema>;

export const SiteConfigSchema = z.object({
  siteName: z.string().min(1).max(80),
  tagline: z.string().max(200).default(''),
  favicon: z.string().default(''),
  baseUrl: z.string().default(''),
  theme: ThemeConfigSchema,
  nav: NavConfigSchema,
  motion: MotionConfigSchema,
  footer: FooterConfigSchema,
  updatedAt: z.string(),
});
export type SiteConfig = z.infer<typeof SiteConfigSchema>;

export const BlockInstanceSchema = z.object({
  id: z.string().min(1),
  type: z.string().min(1),
  visible: z.boolean().default(true),
  props: z.record(z.unknown()).default({}),
});
export type BlockInstance = z.infer<typeof BlockInstanceSchema>;

export const PageStatusSchema = z.enum(['draft', 'published']);
export type PageStatus = z.infer<typeof PageStatusSchema>;

export const SlugSchema = z
  .string()
  .regex(/^$|^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug inválido: usa minúsculas, números y guiones');

export const PageRecordSchema = z.object({
  id: z.string().min(1),
  slug: SlugSchema,
  title: z.string().min(1).max(120),
  description: z.string().max(300).default(''),
  ogImage: z.string().default(''),
  status: PageStatusSchema.default('draft'),
  blocks: z.array(BlockInstanceSchema).default([]),
  publishedBlocks: z.array(BlockInstanceSchema).default([]),
  updatedAt: z.string(),
});
export type PageRecord = z.infer<typeof PageRecordSchema>;

export const PageInputSchema = PageRecordSchema.omit({
  id: true,
  updatedAt: true,
  publishedBlocks: true,
}).extend({
  id: z.string().min(1).optional(),
  publishedBlocks: z.array(BlockInstanceSchema).optional(),
});
export type PageInput = z.infer<typeof PageInputSchema>;

export const MediaItemSchema = z.object({
  id: z.string().min(1),
  filename: z.string().min(1),
  url: z.string().min(1),
  mimeType: z.string().min(1),
  width: z.number().int().nonnegative().default(0),
  height: z.number().int().nonnegative().default(0),
  altText: z.string().max(240).default(''),
  createdAt: z.string(),
});
export type MediaItem = z.infer<typeof MediaItemSchema>;

export const SiteSnapshotSchema = z.object({
  version: z.literal(1),
  exportedAt: z.string(),
  config: SiteConfigSchema,
  pages: z.array(PageRecordSchema),
  media: z.array(MediaItemSchema),
});
export type SiteSnapshot = z.infer<typeof SiteSnapshotSchema>;

export const DEFAULT_MOTION_CONFIG: MotionConfig = {
  pace: 'editorial',
  reveal: 'mask-wipe',
  pulseConfirm: true,
  iconBlurSwap: true,
  sharedElement: true,
  rubberBand: true,
  scrollSnap: true,
};

export function createDefaultSiteConfig(now = new Date().toISOString()): SiteConfig {
  return {
    siteName: 'WebAppHub Studio',
    tagline: 'Portafolio editorial y bloques interactivos sin ruido.',
    favicon: '',
    baseUrl: '',
    theme: {
      preset: 'editorial-paper',
    },
    nav: {
      preset: 'minimal-pill-morph',
      brandLabel: 'WebAppHub',
      links: [
        { label: 'Inicio', href: '/', previewSummary: 'Portada principal del sitio' },
        { label: 'Proyectos', href: '/proyectos', previewSummary: 'Casos de estudio y trabajo seleccionado' },
      ],
      cta: { label: 'Contacto', href: '#contacto' },
      hideOnScroll: true,
      hideScrollMargin: 80,
    },
    motion: { ...DEFAULT_MOTION_CONFIG },
    footer: {
      note: 'Construido con WebAppHub',
      links: [{ label: 'Admin', href: '/admin' }],
    },
    updatedAt: now,
  };
}

export function createDefaultHomePage(now = new Date().toISOString()): PageRecord {
  const blocks: BlockInstance[] = [
    {
      id: 'hero-1',
      type: 'hero',
      visible: true,
      props: {
        headline: 'Diseño editorial bajo control',
        subtitle: 'Bloques estructurados, navegación componible y despliegue dual sin dependencias ocultas.',
        primaryCtaLabel: 'Ver proyectos',
        primaryCtaHref: '/proyectos',
      },
    },
  ];
  return {
    id: 'page-home',
    slug: '',
    title: 'Inicio',
    description: 'Portada principal de WebAppHub.',
    ogImage: '',
    status: 'published',
    blocks,
    publishedBlocks: blocks,
    updatedAt: now,
  };
}

export function createDefaultSnapshot(now = new Date().toISOString()): SiteSnapshot {
  return {
    version: 1,
    exportedAt: now,
    config: createDefaultSiteConfig(now),
    pages: [createDefaultHomePage(now)],
    media: [],
  };
}
