import LZString from 'lz-string';
import type { GreetingCardData } from '../types/greeting';
import { sanitizeGreetingData } from './sanitize';

const DRAFT_STORAGE_KEY = 'merryme:current-draft:v1';
const SAVED_CARDS_KEY = 'merryme:saved-cards:v1';
const FAVORITE_TEMPLATES_KEY = 'merryme:favorite-templates:v1';
const MAX_SAVED_CARDS = 60;
export const RECOMMENDED_MAX_SHARE_URL_LENGTH = 8000;

export interface EncodedShareResult {
  url: string;
  token: string;
  length: number;
  isLongUrl: boolean;
  includesPhoto: boolean;
}

export function encodeGreetingToken(card: GreetingCardData, includePhoto = true): string {
  const sanitized = sanitizeGreetingData(card);
  const payload: Partial<GreetingCardData> = {
    ...sanitized,
    photoDataUrl: includePhoto ? sanitized.photoDataUrl : undefined,
  };
  const json = JSON.stringify(payload);
  return LZString.compressToEncodedURIComponent(json);
}

export function decodeGreetingToken(token: string): GreetingCardData | null {
  if (!token || typeof token !== 'string' || token.length > 200_000) {
    return null;
  }
  try {
    const normalized = token.trim().replace(/ /g, '+');
    const json = LZString.decompressFromEncodedURIComponent(normalized);
    if (!json) return null;
    const parsed: unknown = JSON.parse(json);
    return sanitizeGreetingData(parsed);
  } catch {
    return null;
  }
}

export function buildShareUrl(
  card: GreetingCardData,
  originUrl?: string,
  includePhoto = true
): EncodedShareResult {
  const base =
    originUrl ??
    (typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : 'https://merryme.app/');

  const cleanBase = base.split('#')[0].split('?')[0];
  const token = encodeGreetingToken(card, includePhoto);
  const url = `${cleanBase}#c=${token}`;
  return {
    url,
    token,
    length: url.length,
    isLongUrl: url.length > RECOMMENDED_MAX_SHARE_URL_LENGTH,
    includesPhoto: Boolean(includePhoto && card.photoDataUrl),
  };
}

function parseRawParamMap(raw: string): Map<string, string> {
  const map = new Map<string, string>();
  const cleaned = raw.replace(/^[#?]/, '');
  if (!cleaned) return map;
  for (const part of cleaned.split('&')) {
    if (!part) continue;
    const eq = part.indexOf('=');
    const key = eq === -1 ? part : part.slice(0, eq);
    const val = eq === -1 ? '' : part.slice(eq + 1);
    try {
      map.set(decodeURIComponent(key), decodeURIComponent(val));
    } catch {
      map.set(key, val);
    }
  }
  return map;
}

export function extractTokenFromLocation(
  hash: string,
  search: string,
  pathname = ''
): { token: string | null; slug: string | null; contribute: boolean; mode: 'view' | 'edit' } {
  const searchParams = parseRawParamMap(search);
  const contribute = searchParams.get('contribute') === '1';

  // Cloud greeting path `/g/:slug` or query `?g=:slug`
  const pathMatch = pathname.match(/^\/g\/([a-z0-9-]+)\/?$/i);
  if (pathMatch) {
    return {
      token: null,
      slug: pathMatch[1],
      contribute,
      mode: searchParams.get('mode') === 'edit' ? 'edit' : 'view',
    };
  }
  const querySlug = searchParams.get('g');
  if (querySlug && /^[a-z0-9-]+$/i.test(querySlug)) {
    return {
      token: null,
      slug: querySlug,
      contribute,
      mode: searchParams.get('mode') === 'edit' ? 'edit' : 'view',
    };
  }

  // Priority: hash `#c=...`
  if (hash && hash.startsWith('#')) {
    const hashParams = parseRawParamMap(hash);
    const c = hashParams.get('c');
    if (c) {
      return {
        token: c,
        slug: null,
        contribute: false,
        mode: hashParams.get('mode') === 'edit' ? 'edit' : 'view',
      };
    }
  }

  // Fallback: query `?c=...`
  if (search) {
    const c = searchParams.get('c');
    if (c) {
      return {
        token: c,
        slug: null,
        contribute: false,
        mode: searchParams.get('mode') === 'edit' ? 'edit' : 'view',
      };
    }
  }
  return { token: null, slug: null, contribute: false, mode: 'view' };
}

export function loadDraftFromStorage(): GreetingCardData | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    return sanitizeGreetingData(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function saveDraftToStorage(card: GreetingCardData): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(sanitizeGreetingData(card)));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSavedCards(): GreetingCardData[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SAVED_CARDS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, MAX_SAVED_CARDS).map((item) => sanitizeGreetingData(item));
  } catch {
    return [];
  }
}

export function saveCardToGallery(card: GreetingCardData): GreetingCardData[] {
  const sanitized = sanitizeGreetingData({ ...card, updatedAt: Date.now() });
  const existing = loadSavedCards().filter((item) => item.id !== sanitized.id);
  const next = [sanitized, ...existing].slice(0, MAX_SAVED_CARDS);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(SAVED_CARDS_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota errors
    }
  }
  return next;
}

export function deleteCardFromGallery(id: string): GreetingCardData[] {
  const next = loadSavedCards().filter((item) => item.id !== id);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(SAVED_CARDS_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
  }
  return next;
}

export function toggleCardFavoriteInGallery(id: string): GreetingCardData[] {
  const next = loadSavedCards().map((item) =>
    item.id === id ? { ...item, isFavorite: !item.isFavorite } : item
  );
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(SAVED_CARDS_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
  }
  return next;
}

export function loadFavoriteTemplateIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(FAVORITE_TEMPLATES_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function toggleFavoriteTemplateId(presetId: string): string[] {
  const current = loadFavoriteTemplateIds();
  const next = current.includes(presetId)
    ? current.filter((id) => id !== presetId)
    : [...current, presetId];
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(FAVORITE_TEMPLATES_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
  }
  return next;
}
