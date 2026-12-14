import crypto from 'node:crypto';

export function sha256Hex(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex');
}

export function safeEqualHex(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length || a.length === 0) {
    return false;
  }
  return crypto.timingSafeEqual(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8'));
}

export function generateSecretToken() {
  return crypto.randomBytes(24).toString('base64url');
}

export function generateSlug() {
  return crypto.randomBytes(6).toString('base64url').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8) +
    crypto.randomBytes(2).toString('hex');
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function cleanText(value, maxLen = 500) {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

const SPAM_PATTERNS = [
  /https?:\/\/[^\s]{4,}.*https?:\/\/[^\s]{4,}.*https?:\/\/[^\s]{4,}/i, // 3+ URLs in one message
  /\b(viagra|casino|crypto\s*airdrop|free\s*bitcoin|click\s*here\s*to\s*claim)\b/i,
];

export function looksLikeSpam(text) {
  return SPAM_PATTERNS.some((re) => re.test(text));
}

export function isValidEmail(email) {
  if (typeof email !== 'string') return false;
  const trimmed = email.trim();
  return trimmed.length >= 5 && trimmed.length <= 160 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

export function isValidTimezone(tz) {
  if (typeof tz !== 'string' || !tz.trim()) return false;
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz.trim() });
    return true;
  } catch {
    return false;
  }
}

export class RateLimiter {
  constructor() {
    this.buckets = new Map();
  }

  check(key, limit, windowMs) {
    const now = Date.now();
    const entries = (this.buckets.get(key) || []).filter((ts) => now - ts < windowMs);
    if (entries.length >= limit) {
      this.buckets.set(key, entries);
      return { allowed: false, retryAfterSec: Math.ceil((entries[0] + windowMs - now) / 1000) };
    }
    entries.push(now);
    this.buckets.set(key, entries);
    if (this.buckets.size > 5000) {
      // Prevent unbounded memory growth
      const firstKey = this.buckets.keys().next().value;
      if (firstKey) this.buckets.delete(firstKey);
    }
    return { allowed: true, retryAfterSec: 0 };
  }
}
