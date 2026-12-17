const GA_MEASUREMENT_ID_RE = /^G-[A-Z0-9]{6,16}$/;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    doNotTrack?: string;
  }
}

let activeMeasurementId: string | null = null;

export function validateGaMeasurementId(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim().toUpperCase();
  return GA_MEASUREMENT_ID_RE.test(trimmed) ? trimmed : null;
}

/**
 * Strips URL hash (#c=...) and query token (?c=...) before sending URLs to GA4
 * so personal recipient names, sender names, and messages never leave the browser.
 */
export function sanitizeLocationForAnalytics(href: string): string {
  try {
    const parsed = new URL(href);
    parsed.hash = '';
    parsed.searchParams.delete('c');
    return parsed.toString();
  } catch {
    return '/';
  }
}

export function isDoNotTrackEnabled(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  return (
    navigator.doNotTrack === '1' ||
    window.doNotTrack === '1' ||
    (navigator as Navigator & { msDoNotTrack?: string }).msDoNotTrack === '1'
  );
}

export function initAnalytics(overrideId?: string): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (isDoNotTrackEnabled()) return false;

  const candidate = overrideId ?? (import.meta.env.VITE_GA_MEASUREMENT_ID as string | undefined);
  const validId = validateGaMeasurementId(candidate);
  if (!validId) return false;
  if (activeMeasurementId === validId) return true;

  activeMeasurementId = validId;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    // gtag.js requires the native Arguments object rather than a plain Array
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer?.push(arguments);
  };

  window.gtag('js', new Date());
  window.gtag('config', validId, {
    send_page_view: false,
    anonymize_ip: true,
    page_location: sanitizeLocationForAnalytics(window.location.href),
  });

  const existingScript = document.querySelector(
    `script[src^="https://www.googletagmanager.com/gtag/js?id="]`
  );
  if (!existingScript) {
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(validId)}`;
    document.head.appendChild(script);
  }

  return true;
}

export function isAnalyticsEnabled(): boolean {
  return Boolean(activeMeasurementId && typeof window !== 'undefined' && window.gtag);
}

export function trackPageView(appMode: 'studio' | 'recipient'): void {
  if (!isAnalyticsEnabled() || typeof window === 'undefined') return;
  window.gtag?.('event', 'page_view', {
    page_location: sanitizeLocationForAnalytics(window.location.href),
    page_title: document.title,
    app_mode: appMode,
  });
}

export function trackEvent(
  eventName:
    | 'template_applied'
    | 'card_reveal'
    | 'share_clicked'
    | 'export_downloaded'
    | 'read_aloud_started'
    | 'language_changed',
  params: Record<string, string | number | boolean> = {}
): void {
  if (!isAnalyticsEnabled()) return;
  window.gtag?.('event', eventName, params);
}
