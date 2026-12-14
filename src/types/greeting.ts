export type LanguageCode = 'en' | 'tw' | 'gaa' | 'ee' | 'dag';

export type TranslationSource = 'verified' | 'ai' | 'custom';

export type AudienceId =
  | 'friends'
  | 'family'
  | 'partner'
  | 'classmates'
  | 'colleagues'
  | 'customers';

export type OccasionId =
  | 'christmas'
  | 'newyear'
  | 'valentine'
  | 'birthday'
  | 'easter'
  | 'mothersday'
  | 'fathersday'
  | 'graduation'
  | 'anniversary'
  | 'thankyou'
  | 'hanukkah'
  | 'eid'
  | 'custom'
  | 'love';

export type ThemeId =
  | 'pine-gold'
  | 'crimson-hearth'
  | 'midnight-champagne'
  | 'confetti-cream'
  | 'velvet-rose'
  | 'terracotta-warm'
  | 'cobalt-starlight'
  | 'emerald-lantern'
  | 'ivory-minimal';

export type FontPairId = 'editorial' | 'festive' | 'modern' | 'handwritten';

export type ParticleEffect =
  | 'snow'
  | 'sparkles'
  | 'confetti'
  | 'lanterns'
  | 'petals'
  | 'starlight'
  | 'none';

export type EffectIntensity = 'gentle' | 'balanced' | 'festive';

export type RevealStyle =
  | 'gift'
  | 'envelope'
  | 'tree'
  | 'snowflake'
  | 'card'
  | 'surprise';

// Legacy alias kept for backward compatibility with earlier v1 links
export type EntranceStyle = RevealStyle;

export type FoilStyle = 'gold' | 'silver' | 'rose' | 'ink' | 'none';

export type TextureId = 'linen' | 'grain' | 'smooth';

export type CardAlignment = 'center' | 'left';

export type EmblemId =
  | 'wreath'
  | 'snowflake'
  | 'tree'
  | 'champagne'
  | 'cake'
  | 'heart'
  | 'menorah'
  | 'lantern'
  | 'starburst'
  | 'gift'
  | 'dove';

export type MelodyId = 'jingle' | 'celebration' | 'nocturne' | 'lullaby' | 'none';

export interface CustomPalette {
  bg: string;
  surface: string;
  accent: string;
  text: string;
}

export interface GroupContribution {
  id: string;
  authorName: string;
  showName: boolean;
  message: string;
  status: 'approved' | 'pending' | 'hidden';
  createdAt: string;
}

export interface GreetingCardData {
  v: 1;
  id: string;
  language: LanguageCode;
  translationSource: TranslationSource;
  audience: AudienceId;
  occasion: OccasionId;
  theme: ThemeId;
  useCustomColors: boolean;
  customColors: CustomPalette;
  fontPair: FontPairId;
  alignment: CardAlignment;
  foil: FoilStyle;
  texture: TextureId;
  emblem: EmblemId;
  photoDataUrl?: string;
  voiceNoteDataUrl?: string;
  badgeText: string;
  recipientName: string;
  title: string;
  message: string;
  senderName: string;
  postscript: string;
  dateLabel: string;
  sealInitials: string;
  sealColor: string;
  envelopeColor: string;
  particleEffect: ParticleEffect;
  intensity: EffectIntensity;
  entrance: RevealStyle;
  showLights: boolean;
  melody: MelodyId;
  isPublic: boolean;
  collection: string;
  isFavorite: boolean;
  cloudSlug?: string;
  updatedAt: number;
}

export interface ThemeDefinition {
  id: ThemeId;
  name: string;
  description: string;
  bgGradient: string;
  backdropColor: string;
  cardBg: string;
  cardSurface: string;
  textPrimary: string;
  textMuted: string;
  accent: string;
  particleColors: string[];
  defaultEnvelope: string;
  defaultSeal: string;
  isDark: boolean;
}

export interface TemplatePreset {
  id: string;
  occasion: OccasionId;
  name: string;
  tagline: string;
  data: Omit<GreetingCardData, 'v' | 'id' | 'updatedAt'>;
}
