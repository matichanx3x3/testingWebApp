import type { ThemePresetId } from '@/lib/schema/types';

export interface ResolvedThemeTokens {
  bg: string;
  surface: string;
  surfaceRaised: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentText: string;
  fontDisplay: string;
  fontBody: string;
  radiusControl: number;
  radiusCard: number;
  containerMax: number;
}

export interface ThemePresetDefinition {
  id: Exclude<ThemePresetId, 'custom'>;
  name: string;
  character: string;
  world: string;
  tokens: ResolvedThemeTokens;
}

export const THEME_PRESETS: Record<Exclude<ThemePresetId, 'custom'>, ThemePresetDefinition> = {
  'editorial-paper': {
    id: 'editorial-paper',
    name: 'Editorial Paper',
    character: 'calm, literary, deliberate',
    world: 'printed monograph and warm rag paper',
    tokens: {
      bg: '#f7f5f0',
      surface: '#efece4',
      surfaceRaised: '#ffffff',
      border: 'rgba(23, 22, 20, 0.10)',
      textPrimary: '#171614',
      textSecondary: '#4a4741',
      textMuted: '#767168',
      accent: '#9f331c',
      accentText: '#f7f5f0',
      fontDisplay: "Georgia, 'Iowan Old Style', 'Times New Roman', serif",
      fontBody: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
      radiusControl: 8,
      radiusCard: 14,
      containerMax: 1200,
    },
  },
  'technical-graphite': {
    id: 'technical-graphite',
    name: 'Technical Graphite',
    character: 'exact, quiet, instrumented',
    world: 'dark studio instruments and anodized metal',
    tokens: {
      bg: '#111214',
      surface: '#17191c',
      surfaceRaised: '#202328',
      border: 'rgba(241, 242, 244, 0.09)',
      textPrimary: '#f1f2f4',
      textSecondary: '#a8adb8',
      textMuted: '#767c89',
      accent: '#e8eaed',
      accentText: '#111214',
      fontDisplay: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
      fontBody: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
      radiusControl: 8,
      radiusCard: 12,
      containerMax: 1280,
    },
  },
  'warm-studio': {
    id: 'warm-studio',
    name: 'Warm Studio',
    character: 'tactile, grounded, understated',
    world: 'limestone, oak table and botanical ink',
    tokens: {
      bg: '#f3efe8',
      surface: '#e9e3d8',
      surfaceRaised: '#faf8f4',
      border: 'rgba(28, 25, 23, 0.10)',
      textPrimary: '#1c1917',
      textSecondary: '#524b44',
      textMuted: '#7c746b',
      accent: '#1f513f',
      accentText: '#f7f5f0',
      fontDisplay: "Georgia, 'Palatino Linotype', serif",
      fontBody: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
      radiusControl: 10,
      radiusCard: 16,
      containerMax: 1160,
    },
  },
};
