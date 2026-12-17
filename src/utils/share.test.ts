import { describe, expect, it } from 'vitest';
import { OCCASION_REGISTRY } from '../data/occasions';
import { createDefaultGreeting, TEMPLATE_PRESETS } from '../data/presets';
import {
  SUPPORTED_LANGUAGES,
  UI_TRANSLATIONS,
  VERIFIED_CHRISTMAS_GREETINGS,
} from '../data/translations';
import {
  sanitizeAudioDataUrl,
  sanitizeGreetingData,
  sanitizeHexColor,
  sanitizeImageDataUrl,
} from './sanitize';
import {
  initAnalytics,
  sanitizeLocationForAnalytics,
  validateGaMeasurementId,
} from './analytics';
import { buildShareUrl, decodeGreetingToken, extractTokenFromLocation } from './share';
import { detectVoiceAvailability } from './speech';

describe('sanitizeGreetingData', () => {
  it('preserves valid greeting fields and normalizes seal initials', () => {
    const base = createDefaultGreeting();
    const cleaned = sanitizeGreetingData({
      ...base,
      sealInitials: 'ab',
      recipientName: 'Clara',
      title: 'Happy Holidays!',
      language: 'tw',
    });
    expect(cleaned.sealInitials).toBe('AB');
    expect(cleaned.recipientName).toBe('Clara');
    expect(cleaned.title).toBe('Happy Holidays!');
    expect(cleaned.language).toBe('tw');
  });

  it('maps legacy v1 entrance names to new reveal styles cleanly', () => {
    const cleaned = sanitizeGreetingData({ entrance: 'book' });
    expect(cleaned.entrance).toBe('card');
  });

  it('rejects unsafe SVG data URLs and keeps safe raster data URLs', () => {
    expect(
      sanitizeImageDataUrl('data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9YWxlcnQoMSk+PC9zdmc+')
    ).toBeUndefined();
    expect(sanitizeImageDataUrl('javascript:alert(1)')).toBeUndefined();
    const safePng =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
    expect(sanitizeImageDataUrl(safePng)).toBe(safePng);
    expect(sanitizeAudioDataUrl('data:text/html;base64,PHNjcmlwdD4=')).toBeUndefined();
    expect(sanitizeAudioDataUrl('data:audio/webm;codecs=opus;base64,GkXf')).toBe(
      'data:audio/webm;codecs=opus;base64,GkXf'
    );
  });

  it('falls back safely on invalid enums, hex colors, or malformed objects', () => {
    const cleaned = sanitizeGreetingData({
      occasion: 'unknown-occasion',
      theme: 'not-a-theme',
      sealColor: 'red;position:fixed',
      particleEffect: 'xss',
      message: 'Hello\u0000World',
      language: 'invalid-lang',
    });
    const defaults = createDefaultGreeting();
    expect(cleaned.occasion).toBe(defaults.occasion);
    expect(cleaned.theme).toBe(defaults.theme);
    expect(cleaned.language).toBe('en');
    expect(cleaned.sealColor).toBe(defaults.sealColor);
    expect(cleaned.particleEffect).toBe(defaults.particleEffect);
    expect(cleaned.message).toBe('HelloWorld');
    expect(sanitizeHexColor('#ABCDEF', '#000000')).toBe('#abcdef');
    expect(sanitizeHexColor('bad', '#000000')).toBe('#000000');
  });
});

describe('share URL encoding and decoding', () => {
  it('roundtrips a greeting card cleanly through compressed URLs', () => {
    const card = createDefaultGreeting();
    card.recipientName = 'Jordan & Alex';
    card.message = 'Line one\nLine two with Twi ɛ ɔ 🎉';
    card.language = 'tw';
    card.particleEffect = 'confetti';
    card.entrance = 'tree';

    const share = buildShareUrl(card, 'https://merryme.example/');
    const parsedUrl = new URL(share.url);
    const extracted = extractTokenFromLocation(parsedUrl.hash, parsedUrl.search, parsedUrl.pathname);
    expect(extracted.token).toBe(share.token);
    expect(extracted.mode).toBe('view');

    const decoded = decodeGreetingToken(extracted.token!);
    expect(decoded).not.toBeNull();
    expect(decoded!.recipientName).toBe('Jordan & Alex');
    expect(decoded!.message).toBe('Line one\nLine two with Twi ɛ ɔ 🎉');
    expect(decoded!.language).toBe('tw');
    expect(decoded!.entrance).toBe('tree');
  });

  it('extracts cloud greeting slug from /g/:slug and ?contribute=1', () => {
    const extracted = extractTokenFromLocation('', '?contribute=1', '/g/xmas2026');
    expect(extracted.slug).toBe('xmas2026');
    expect(extracted.contribute).toBe(true);
  });

  it('returns null gracefully on corrupted tokens', () => {
    expect(decodeGreetingToken('')).toBeNull();
    expect(decodeGreetingToken('%%%invalid%%%')).toBeNull();
  });
});

describe('multilingual, all-occasion, and speech checks', () => {
  it('provides verified Christmas wishes for all 5 supported languages and 6 audiences', () => {
    expect(SUPPORTED_LANGUAGES.map((l) => l.code)).toEqual(['en', 'tw', 'gaa', 'ee', 'dag']);
    for (const lang of SUPPORTED_LANGUAGES) {
      expect(UI_TRANSLATIONS[lang.code]).toBeDefined();
      const map = VERIFIED_CHRISTMAS_GREETINGS[lang.code];
      expect(Object.keys(map)).toEqual([
        'friends',
        'family',
        'partner',
        'classmates',
        'colleagues',
        'customers',
      ]);
      for (const wish of Object.values(map)) {
        expect(wish.title.length).toBeGreaterThan(3);
        expect(wish.message.length).toBeGreaterThan(10);
      }
    }
  });

  it('supports future occasions cleanly in OCCASION_REGISTRY with Christmas as primary focus', () => {
    expect(OCCASION_REGISTRY[0].id).toBe('christmas');
    expect(OCCASION_REGISTRY[0].primaryFocus).toBe(true);
    expect(OCCASION_REGISTRY.length).toBeGreaterThanOrEqual(12);
    expect(TEMPLATE_PRESETS.length).toBeGreaterThanOrEqual(8);
  });

  it('honestly reports speech voice availability in non-browser Node environments', () => {
    const avail = detectVoiceAvailability('tw');
    expect(avail.supported).toBe(false);
    expect(avail.matchingVoices).toHaveLength(0);
  });

  it('validates GA4 Measurement IDs and strips personal #c= tokens from analytics URLs', () => {
    expect(validateGaMeasurementId('g-abc12345')).toBe('G-ABC12345');
    expect(validateGaMeasurementId('G-1234567890')).toBe('G-1234567890');
    expect(validateGaMeasurementId('UA-12345-1')).toBeNull();
    expect(validateGaMeasurementId('<script>alert(1)</script>')).toBeNull();

    const cleaned = sanitizeLocationForAnalytics(
      'https://phantom-cypher.github.io/merryme/?c=secretPayload&g=xmas#c=N4IgSecret'
    );
    expect(cleaned).toBe('https://phantom-cypher.github.io/merryme/?g=xmas');
  });

  it('pushes native Arguments objects (not Arrays) to window.dataLayer for gtag.js', () => {
    const pushed: unknown[] = [];
    const fakeDoc = {
      title: 'MERRYME',
      head: { appendChild: () => {} },
      querySelector: () => ({}),
    };
    const fakeWin = {
      dataLayer: pushed,
      location: { href: 'https://phantom-cypher.github.io/merryme/#c=private' },
    };
    Object.assign(globalThis, {
      window: fakeWin,
      document: fakeDoc,
    });

    const ok = initAnalytics('G-0ZYYFXGXRF');
    expect(ok).toBe(true);
    expect(pushed.length).toBeGreaterThanOrEqual(2);
    expect(Array.isArray(pushed[0])).toBe(false);
    expect(Object.prototype.toString.call(pushed[0])).toBe('[object Arguments]');

    delete (globalThis as Record<string, unknown>).window;
    delete (globalThis as Record<string, unknown>).document;
  });
});
