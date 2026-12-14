import { FOIL_STYLES, THEMES } from '../data/presets';
import type { FontPairId, GreetingCardData, ThemeDefinition } from '../types/greeting';

export interface ResolvedStyle {
  theme: ThemeDefinition;
  bgGradient: string;
  cardBg: string;
  cardSurface: string;
  textPrimary: string;
  textMuted: string;
  accent: string;
  foilColor: string;
  fontClass: string;
  bodyFontClass: string;
  isDark: boolean;
}

function isColorDark(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.5;
}

export function resolveCardStyle(card: GreetingCardData): ResolvedStyle {
  const baseTheme = THEMES[card.theme];
  const cardBg = card.useCustomColors ? card.customColors.bg : baseTheme.cardBg;
  const cardSurface = card.useCustomColors ? card.customColors.surface : baseTheme.cardSurface;
  const textPrimary = card.useCustomColors ? card.customColors.text : baseTheme.textPrimary;
  const accent = card.useCustomColors ? card.customColors.accent : baseTheme.accent;
  const isDark = card.useCustomColors ? isColorDark(cardBg) : baseTheme.isDark;

  const textMuted = card.useCustomColors
    ? isDark
      ? 'rgba(255,255,255,0.75)'
      : 'rgba(24,24,27,0.68)'
    : baseTheme.textMuted;

  const foilEntry = FOIL_STYLES.find((f) => f.id === card.foil);
  const foilColor =
    card.foil === 'none'
      ? 'transparent'
      : foilEntry?.color || accent;

  const fontMap: Record<FontPairId, { heading: string; body: string }> = {
    editorial: { heading: 'font-editorial', body: 'font-modern' },
    festive: { heading: 'font-playfair', body: 'font-editorial' },
    modern: { heading: 'font-modern', body: 'font-modern' },
    handwritten: { heading: 'font-script', body: 'font-modern' },
  };

  const fontSpec = fontMap[card.fontPair];

  return {
    theme: baseTheme,
    bgGradient: card.useCustomColors
      ? `linear-gradient(145deg, ${cardBg} 0%, ${cardSurface} 100%)`
      : baseTheme.bgGradient,
    cardBg,
    cardSurface,
    textPrimary,
    textMuted,
    accent,
    foilColor,
    fontClass: fontSpec.heading,
    bodyFontClass: fontSpec.body,
    isDark,
  };
}
