import type { ThemeConfig } from '@/lib/schema/types';
import { ResolvedThemeTokens, THEME_PRESETS } from './presets';

function parseHex(hex: string): [number, number, number] | null {
  const clean = hex.trim().replace(/^#/, '');
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  if (clean.length === 6) {
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  }
  return null;
}

function relativeLuminance(rgb: [number, number, number]): number {
  const [r, g, b] = rgb.map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(hexA: string, hexB: string): number {
  const a = parseHex(hexA);
  const b = parseHex(hexB);
  if (!a || !b) return 1;
  const lumA = relativeLuminance(a);
  const lumB = relativeLuminance(b);
  const [lighter, darker] = lumA >= lumB ? [lumA, lumB] : [lumB, lumA];
  return (lighter + 0.05) / (darker + 0.05);
}

export interface ThemeResolutionResult {
  tokens: ResolvedThemeTokens;
  cssVars: Record<string, string>;
  warnings: string[];
}

export function resolveTheme(config: ThemeConfig): ThemeResolutionResult {
  const baseKey = config.preset === 'custom' ? 'editorial-paper' : config.preset;
  const base = THEME_PRESETS[baseKey].tokens;
  const custom = config.custom ?? {};
  const warnings: string[] = [];

  const tokens: ResolvedThemeTokens = {
    bg: custom.bg ?? base.bg,
    surface: custom.surface ?? base.surface,
    surfaceRaised: custom.surfaceRaised ?? base.surfaceRaised,
    border: custom.border ?? base.border,
    textPrimary: custom.textPrimary ?? base.textPrimary,
    textSecondary: custom.textSecondary ?? base.textSecondary,
    textMuted: custom.textMuted ?? base.textMuted,
    accent: custom.accent ?? base.accent,
    accentText: custom.accentText ?? base.accentText,
    fontDisplay: custom.fontDisplay ?? base.fontDisplay,
    fontBody: custom.fontBody ?? base.fontBody,
    radiusControl: custom.radiusControl ?? base.radiusControl,
    radiusCard: custom.radiusCard ?? base.radiusCard,
    containerMax: custom.containerMax ?? base.containerMax,
  };

  // Enforce WCAG AA >= 4.5:1 for accent button label
  const ratio = contrastRatio(tokens.accent, tokens.accentText);
  if (ratio < 4.5) {
    const darkRatio = contrastRatio(tokens.accent, '#111214');
    const lightRatio = contrastRatio(tokens.accent, '#f7f5f0');
    tokens.accentText = darkRatio >= lightRatio ? '#111214' : '#f7f5f0';
    warnings.push(
      `accentText ajustado automáticamente para cumplir contraste WCAG AA (≥ 4.5:1) sobre ${tokens.accent}`
    );
  }

  const cssVars: Record<string, string> = {
    '--wh-bg': tokens.bg,
    '--wh-surface': tokens.surface,
    '--wh-surface-raised': tokens.surfaceRaised,
    '--wh-border': tokens.border,
    '--wh-text-primary': tokens.textPrimary,
    '--wh-text-secondary': tokens.textSecondary,
    '--wh-text-muted': tokens.textMuted,
    '--wh-accent': tokens.accent,
    '--wh-accent-text': tokens.accentText,
    '--wh-font-display': tokens.fontDisplay,
    '--wh-font-body': tokens.fontBody,
    '--wh-radius-control': `${tokens.radiusControl}px`,
    '--wh-radius-card': `${tokens.radiusCard}px`,
    '--wh-radius-panel': `${tokens.radiusCard + 4}px`,
    '--wh-container-max': `${tokens.containerMax}px`,
  };

  return { tokens, cssVars, warnings };
}
