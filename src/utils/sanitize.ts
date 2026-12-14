import { createDefaultGreeting, generateCardId } from '../data/presets';
import type {
  AudienceId,
  CardAlignment,
  EffectIntensity,
  EmblemId,
  FoilStyle,
  FontPairId,
  GreetingCardData,
  LanguageCode,
  MelodyId,
  OccasionId,
  ParticleEffect,
  RevealStyle,
  TextureId,
  ThemeId,
  TranslationSource,
} from '../types/greeting';

const VALID_LANGUAGES = new Set<LanguageCode>(['en', 'tw', 'gaa', 'ee', 'dag']);
const VALID_TRANSLATION_SOURCES = new Set<TranslationSource>(['verified', 'ai', 'custom']);
const VALID_AUDIENCES = new Set<AudienceId>([
  'friends',
  'family',
  'partner',
  'classmates',
  'colleagues',
  'customers',
]);

const VALID_OCCASIONS = new Set<OccasionId>([
  'christmas',
  'newyear',
  'valentine',
  'birthday',
  'easter',
  'mothersday',
  'fathersday',
  'graduation',
  'anniversary',
  'thankyou',
  'hanukkah',
  'eid',
  'custom',
  'love',
]);

const VALID_THEMES = new Set<ThemeId>([
  'pine-gold',
  'crimson-hearth',
  'midnight-champagne',
  'confetti-cream',
  'velvet-rose',
  'terracotta-warm',
  'cobalt-starlight',
  'emerald-lantern',
  'ivory-minimal',
]);

const VALID_FONTS = new Set<FontPairId>(['editorial', 'festive', 'modern', 'handwritten']);
const VALID_PARTICLES = new Set<ParticleEffect>([
  'snow',
  'sparkles',
  'confetti',
  'lanterns',
  'petals',
  'starlight',
  'none',
]);
const VALID_INTENSITIES = new Set<EffectIntensity>(['gentle', 'balanced', 'festive']);
const VALID_REVEALS = new Set<RevealStyle>([
  'gift',
  'envelope',
  'tree',
  'snowflake',
  'card',
  'surprise',
]);
const VALID_FOILS = new Set<FoilStyle>(['gold', 'silver', 'rose', 'ink', 'none']);
const VALID_TEXTURES = new Set<TextureId>(['linen', 'grain', 'smooth']);
const VALID_ALIGNMENTS = new Set<CardAlignment>(['center', 'left']);
const VALID_EMBLEMS = new Set<EmblemId>([
  'tree',
  'wreath',
  'snowflake',
  'champagne',
  'cake',
  'heart',
  'menorah',
  'lantern',
  'starburst',
  'gift',
  'dove',
]);
const VALID_MELODIES = new Set<MelodyId>(['jingle', 'celebration', 'nocturne', 'lullaby', 'none']);

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const SAFE_IMAGE_DATA_URL_RE = /^data:image\/(?:png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/;
const SAFE_AUDIO_DATA_URL_RE =
  /^data:audio\/(?:webm|ogg|mp4|mpeg)(?:;\s*codecs=[a-zA-Z0-9._-]+)?;base64,[A-Za-z0-9+/=]+$/;
const MAX_IMAGE_DATA_URL_LENGTH = 160_000;
const MAX_AUDIO_DATA_URL_LENGTH = 260_000;

export function sanitizeHexColor(value: unknown, fallback: string): string {
  if (typeof value === 'string' && HEX_COLOR_RE.test(value.trim())) {
    return value.trim().toLowerCase();
  }
  return fallback;
}

export function sanitizeText(value: unknown, maxLength: number, fallback = ''): string {
  if (typeof value !== 'string') return fallback;
  const cleaned = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
  return cleaned.slice(0, maxLength);
}

export function sanitizeImageDataUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed.length > MAX_IMAGE_DATA_URL_LENGTH) {
    return undefined;
  }
  if (!SAFE_IMAGE_DATA_URL_RE.test(trimmed)) {
    return undefined;
  }
  return trimmed;
}

export function sanitizeAudioDataUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed.length > MAX_AUDIO_DATA_URL_LENGTH) {
    return undefined;
  }
  if (!SAFE_AUDIO_DATA_URL_RE.test(trimmed)) {
    return undefined;
  }
  return trimmed;
}

function normalizeReveal(value: unknown, fallback: RevealStyle): RevealStyle {
  if (VALID_REVEALS.has(value as RevealStyle)) return value as RevealStyle;
  // Backward compatibility for earlier v1 entrance keys
  if (value === 'book') return 'card';
  if (value === 'ribbon') return 'gift';
  if (value === 'bloom') return 'snowflake';
  return fallback;
}

export function sanitizeGreetingData(raw: unknown): GreetingCardData {
  const defaults = createDefaultGreeting();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return defaults;
  }

  const input = raw as Record<string, unknown>;
  const rawCustom =
    input.customColors && typeof input.customColors === 'object' && !Array.isArray(input.customColors)
      ? (input.customColors as Record<string, unknown>)
      : {};

  const cloudSlugRaw = sanitizeText(input.cloudSlug, 48, '');
  const cloudSlug = /^[a-z0-9-]{4,48}$/i.test(cloudSlugRaw) ? cloudSlugRaw : undefined;

  return {
    v: 1,
    id: sanitizeText(input.id, 32, generateCardId()) || generateCardId(),
    language: VALID_LANGUAGES.has(input.language as LanguageCode)
      ? (input.language as LanguageCode)
      : defaults.language,
    translationSource: VALID_TRANSLATION_SOURCES.has(input.translationSource as TranslationSource)
      ? (input.translationSource as TranslationSource)
      : defaults.translationSource,
    audience: VALID_AUDIENCES.has(input.audience as AudienceId)
      ? (input.audience as AudienceId)
      : defaults.audience,
    occasion: VALID_OCCASIONS.has(input.occasion as OccasionId)
      ? (input.occasion as OccasionId)
      : defaults.occasion,
    theme: VALID_THEMES.has(input.theme as ThemeId) ? (input.theme as ThemeId) : defaults.theme,
    useCustomColors: Boolean(input.useCustomColors),
    customColors: {
      bg: sanitizeHexColor(rawCustom.bg, defaults.customColors.bg),
      surface: sanitizeHexColor(rawCustom.surface, defaults.customColors.surface),
      accent: sanitizeHexColor(rawCustom.accent, defaults.customColors.accent),
      text: sanitizeHexColor(rawCustom.text, defaults.customColors.text),
    },
    fontPair: VALID_FONTS.has(input.fontPair as FontPairId)
      ? (input.fontPair as FontPairId)
      : defaults.fontPair,
    alignment: VALID_ALIGNMENTS.has(input.alignment as CardAlignment)
      ? (input.alignment as CardAlignment)
      : defaults.alignment,
    foil: VALID_FOILS.has(input.foil as FoilStyle) ? (input.foil as FoilStyle) : defaults.foil,
    texture: VALID_TEXTURES.has(input.texture as TextureId)
      ? (input.texture as TextureId)
      : defaults.texture,
    emblem: VALID_EMBLEMS.has(input.emblem as EmblemId)
      ? (input.emblem as EmblemId)
      : defaults.emblem,
    photoDataUrl: sanitizeImageDataUrl(input.photoDataUrl),
    voiceNoteDataUrl: sanitizeAudioDataUrl(input.voiceNoteDataUrl),
    badgeText: sanitizeText(input.badgeText, 40, defaults.badgeText),
    recipientName: sanitizeText(input.recipientName, 80, defaults.recipientName),
    title: sanitizeText(input.title, 140, defaults.title),
    message: sanitizeText(input.message, 1200, defaults.message),
    senderName: sanitizeText(input.senderName, 80, defaults.senderName),
    postscript: sanitizeText(input.postscript, 140, defaults.postscript),
    dateLabel: sanitizeText(input.dateLabel, 40, defaults.dateLabel),
    sealInitials: sanitizeText(input.sealInitials, 3, defaults.sealInitials).toUpperCase(),
    sealColor: sanitizeHexColor(input.sealColor, defaults.sealColor),
    envelopeColor: sanitizeHexColor(input.envelopeColor, defaults.envelopeColor),
    particleEffect: VALID_PARTICLES.has(input.particleEffect as ParticleEffect)
      ? (input.particleEffect as ParticleEffect)
      : defaults.particleEffect,
    intensity: VALID_INTENSITIES.has(input.intensity as EffectIntensity)
      ? (input.intensity as EffectIntensity)
      : defaults.intensity,
    entrance: normalizeReveal(input.entrance, defaults.entrance),
    showLights: typeof input.showLights === 'boolean' ? input.showLights : defaults.showLights,
    melody: VALID_MELODIES.has(input.melody as MelodyId)
      ? (input.melody as MelodyId)
      : defaults.melody,
    isPublic: Boolean(input.isPublic),
    collection: sanitizeText(input.collection, 40, defaults.collection) || 'General',
    isFavorite: Boolean(input.isFavorite),
    cloudSlug,
    updatedAt:
      typeof input.updatedAt === 'number' && Number.isFinite(input.updatedAt)
        ? input.updatedAt
        : Date.now(),
  };
}
