import type {
  AudienceId,
  EmblemId,
  OccasionId,
  ParticleEffect,
  RevealStyle,
  ThemeId,
} from '../types/greeting';

export interface OccasionDefinition {
  id: OccasionId;
  label: string;
  emoji: string;
  primaryFocus?: boolean;
  featuredInCurrentRelease: boolean;
  defaultTheme: ThemeId;
  defaultEmblem: EmblemId;
  defaultParticle: ParticleEffect;
  defaultReveal: RevealStyle;
  defaultBadge: string;
}

/**
 * Extensible all-occasion registry.
 * Christmas is the primary focus of this release; future occasions plug in here
 * without rebuilding the editor, reveal engine, sharing, or backend.
 */
export const OCCASION_REGISTRY: OccasionDefinition[] = [
  {
    id: 'christmas',
    label: 'Christmas',
    emoji: '🎄',
    primaryFocus: true,
    featuredInCurrentRelease: true,
    defaultTheme: 'pine-gold',
    defaultEmblem: 'tree',
    defaultParticle: 'snow',
    defaultReveal: 'gift',
    defaultBadge: 'Merry Christmas',
  },
  {
    id: 'newyear',
    label: 'New Year',
    emoji: '🥂',
    featuredInCurrentRelease: true,
    defaultTheme: 'midnight-champagne',
    defaultEmblem: 'champagne',
    defaultParticle: 'sparkles',
    defaultReveal: 'envelope',
    defaultBadge: 'Happy New Year',
  },
  {
    id: 'valentine',
    label: "Valentine's Day",
    emoji: '🌹',
    featuredInCurrentRelease: true,
    defaultTheme: 'velvet-rose',
    defaultEmblem: 'heart',
    defaultParticle: 'petals',
    defaultReveal: 'envelope',
    defaultBadge: 'With Love',
  },
  {
    id: 'birthday',
    label: 'Birthday',
    emoji: '🎂',
    featuredInCurrentRelease: true,
    defaultTheme: 'confetti-cream',
    defaultEmblem: 'cake',
    defaultParticle: 'confetti',
    defaultReveal: 'surprise',
    defaultBadge: 'Happy Birthday',
  },
  {
    id: 'easter',
    label: 'Easter',
    emoji: '🕊️',
    featuredInCurrentRelease: true,
    defaultTheme: 'ivory-minimal',
    defaultEmblem: 'dove',
    defaultParticle: 'sparkles',
    defaultReveal: 'card',
    defaultBadge: 'Happy Easter',
  },
  {
    id: 'mothersday',
    label: "Mother's Day",
    emoji: '💐',
    featuredInCurrentRelease: true,
    defaultTheme: 'terracotta-warm',
    defaultEmblem: 'heart',
    defaultParticle: 'petals',
    defaultReveal: 'card',
    defaultBadge: "Happy Mother's Day",
  },
  {
    id: 'fathersday',
    label: "Father's Day",
    emoji: '🌟',
    featuredInCurrentRelease: true,
    defaultTheme: 'cobalt-starlight',
    defaultEmblem: 'starburst',
    defaultParticle: 'starlight',
    defaultReveal: 'card',
    defaultBadge: "Happy Father's Day",
  },
  {
    id: 'graduation',
    label: 'Graduation',
    emoji: '🎓',
    featuredInCurrentRelease: true,
    defaultTheme: 'midnight-champagne',
    defaultEmblem: 'starburst',
    defaultParticle: 'confetti',
    defaultReveal: 'surprise',
    defaultBadge: 'Congratulations',
  },
  {
    id: 'anniversary',
    label: 'Anniversary',
    emoji: '💍',
    featuredInCurrentRelease: true,
    defaultTheme: 'velvet-rose',
    defaultEmblem: 'heart',
    defaultParticle: 'sparkles',
    defaultReveal: 'envelope',
    defaultBadge: 'Happy Anniversary',
  },
  {
    id: 'thankyou',
    label: 'Thank You',
    emoji: '🌿',
    featuredInCurrentRelease: true,
    defaultTheme: 'terracotta-warm',
    defaultEmblem: 'dove',
    defaultParticle: 'sparkles',
    defaultReveal: 'card',
    defaultBadge: 'With Gratitude',
  },
  {
    id: 'hanukkah',
    label: 'Hanukkah',
    emoji: '🕎',
    featuredInCurrentRelease: true,
    defaultTheme: 'cobalt-starlight',
    defaultEmblem: 'menorah',
    defaultParticle: 'starlight',
    defaultReveal: 'envelope',
    defaultBadge: 'Happy Hanukkah',
  },
  {
    id: 'eid',
    label: 'Eid & Celebrations',
    emoji: '🏮',
    featuredInCurrentRelease: true,
    defaultTheme: 'emerald-lantern',
    defaultEmblem: 'lantern',
    defaultParticle: 'lanterns',
    defaultReveal: 'envelope',
    defaultBadge: 'Eid Mubarak',
  },
  {
    id: 'custom',
    label: 'Any Occasion',
    emoji: '✨',
    featuredInCurrentRelease: true,
    defaultTheme: 'ivory-minimal',
    defaultEmblem: 'starburst',
    defaultParticle: 'none',
    defaultReveal: 'card',
    defaultBadge: 'Warm Wishes',
  },
];

export const AUDIENCES: { id: AudienceId; label: string }[] = [
  { id: 'friends', label: 'Friends' },
  { id: 'family', label: 'Family' },
  { id: 'partner', label: 'Partner' },
  { id: 'classmates', label: 'Classmates' },
  { id: 'colleagues', label: 'Colleagues' },
  { id: 'customers', label: 'Customers & Clients' },
];

export function getOccasionDefinition(id: OccasionId): OccasionDefinition {
  const normalized = id === 'love' ? 'anniversary' : id;
  return (
    OCCASION_REGISTRY.find((item) => item.id === normalized) ?? OCCASION_REGISTRY[0]
  );
}
