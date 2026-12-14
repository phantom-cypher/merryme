import type { GreetingCardData, GroupContribution } from '../types/greeting';

const ADMIN_TOKENS_KEY = 'merryme:cloud-admin-tokens:v1';

export interface ServerCapabilities {
  sqlite: boolean;
  groupGreetings: boolean;
  scheduler: boolean;
  openGraph: boolean;
  emailDispatchConfigured: boolean;
  emailMode: string;
  aiTranslationConfigured: boolean;
  serverTtsConfigured: boolean;
}

export interface PublishedGreetingInfo {
  slug: string;
  adminToken: string;
  publicPath: string;
  invitePath: string;
}

export interface ScheduledDelivery {
  id: string;
  slug: string;
  recipientName: string;
  recipientEmail?: string | null;
  deliveryChannel: 'link' | 'email';
  timezone: string;
  deliverAtUtc: number;
  status: 'scheduled' | 'delivered' | 'email_sent' | 'email_not_configured' | 'delivery_failed' | 'cancelled';
  statusDetail?: string | null;
  deliveredAt?: number | null;
}

export interface CloudGreetingResponse {
  slug: string;
  card: GreetingCardData;
  settings: {
    isPublic: boolean;
    hasPasscode: boolean;
    groupEnabled: boolean;
    groupLocked: boolean;
    showContributorNames: boolean;
    requireModeration: boolean;
    isFlagged: boolean;
  };
  contributions: GroupContribution[];
}

export function getSavedAdminToken(slug: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(ADMIN_TOKENS_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, string>;
    return typeof map[slug] === 'string' ? map[slug] : null;
  } catch {
    return null;
  }
}

export function saveAdminToken(slug: string, token: string): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(ADMIN_TOKENS_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    map[slug] = token;
    window.localStorage.setItem(ADMIN_TOKENS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

async function apiJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const err = new Error(
      typeof data.error === 'string' ? data.error : `Request failed (HTTP ${res.status})`
    ) as Error & { status?: number; code?: string; requiresPasscode?: boolean };
    err.status = res.status;
    if (typeof data.code === 'string') err.code = data.code;
    if (Boolean(data.requiresPasscode)) err.requiresPasscode = true;
    throw err;
  }
  return data as T;
}

export async function checkBackendHealth(): Promise<{
  available: boolean;
  capabilities?: ServerCapabilities;
}> {
  try {
    const data = await apiJson<{ ok: boolean; capabilities: ServerCapabilities }>('/api/health');
    return { available: Boolean(data.ok), capabilities: data.capabilities };
  } catch {
    return { available: false };
  }
}

export async function publishGreetingToCloud(
  card: GreetingCardData,
  options: {
    passcode?: string;
    groupEnabled?: boolean;
    showContributorNames?: boolean;
    requireModeration?: boolean;
  } = {}
): Promise<PublishedGreetingInfo> {
  const result = await apiJson<PublishedGreetingInfo>('/api/greetings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ card, ...options }),
  });
  saveAdminToken(result.slug, result.adminToken);
  return result;
}

export async function updateCloudGreeting(
  slug: string,
  adminToken: string,
  card: GreetingCardData
): Promise<void> {
  await apiJson(`/api/greetings/${encodeURIComponent(slug)}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'X-Admin-Token': adminToken,
    },
    body: JSON.stringify({ card }),
  });
}

export async function updateCloudPrivacy(
  slug: string,
  adminToken: string,
  patch: {
    isPublic?: boolean;
    passcode?: string;
    groupEnabled?: boolean;
    groupLocked?: boolean;
    showContributorNames?: boolean;
    requireModeration?: boolean;
  }
): Promise<void> {
  await apiJson(`/api/greetings/${encodeURIComponent(slug)}/privacy`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'X-Admin-Token': adminToken,
    },
    body: JSON.stringify(patch),
  });
}

export async function fetchCloudGreeting(
  slug: string,
  passcode?: string
): Promise<CloudGreetingResponse> {
  const headers: Record<string, string> = {};
  const admin = getSavedAdminToken(slug);
  if (admin) headers['X-Admin-Token'] = admin;
  if (passcode) headers['X-Greeting-Passcode'] = passcode;
  return apiJson<CloudGreetingResponse>(`/api/greetings/${encodeURIComponent(slug)}`, {
    headers,
  });
}

export async function submitGroupContribution(
  slug: string,
  payload: { authorName: string; showName: boolean; message: string }
): Promise<{ id: string; status: string; message: string }> {
  return apiJson(`/api/greetings/${encodeURIComponent(slug)}/contributions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export async function fetchModerationQueue(
  slug: string,
  adminToken: string
): Promise<GroupContribution[]> {
  const res = await apiJson<{ contributions: GroupContribution[] }>(
    `/api/greetings/${encodeURIComponent(slug)}/contributions/all`,
    { headers: { 'X-Admin-Token': adminToken } }
  );
  return res.contributions;
}

export async function moderateContribution(
  slug: string,
  adminToken: string,
  contribId: string,
  status: 'approved' | 'hidden' | 'delete'
): Promise<void> {
  if (status === 'delete') {
    await apiJson(
      `/api/greetings/${encodeURIComponent(slug)}/contributions/${encodeURIComponent(contribId)}`,
      { method: 'DELETE', headers: { 'X-Admin-Token': adminToken } }
    );
    return;
  }
  await apiJson(
    `/api/greetings/${encodeURIComponent(slug)}/contributions/${encodeURIComponent(contribId)}`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'X-Admin-Token': adminToken,
      },
      body: JSON.stringify({ status }),
    }
  );
}

export async function reportCloudGreeting(slug: string, reason: string): Promise<{ message: string }> {
  return apiJson(`/api/greetings/${encodeURIComponent(slug)}/report`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reason }),
  });
}

export async function createScheduledDelivery(
  adminToken: string,
  payload: {
    slug: string;
    recipientName: string;
    recipientEmail?: string;
    deliveryChannel: 'link' | 'email';
    timezone: string;
    deliverAtUtc: number;
  }
): Promise<ScheduledDelivery> {
  const res = await apiJson<{ schedule: ScheduledDelivery }>('/api/schedules', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Admin-Token': adminToken,
    },
    body: JSON.stringify(payload),
  });
  return res.schedule;
}

export async function fetchSchedules(
  slug: string,
  adminToken: string
): Promise<ScheduledDelivery[]> {
  const res = await apiJson<{ schedules: ScheduledDelivery[] }>(
    `/api/schedules?slug=${encodeURIComponent(slug)}`,
    { headers: { 'X-Admin-Token': adminToken } }
  );
  return res.schedules;
}

export async function updateSchedule(
  id: string,
  adminToken: string,
  patch: { deliverAtUtc?: number; timezone?: string; recipientName?: string }
): Promise<void> {
  await apiJson(`/api/schedules/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'X-Admin-Token': adminToken,
    },
    body: JSON.stringify(patch),
  });
}

export async function cancelSchedule(id: string, adminToken: string): Promise<void> {
  await apiJson(`/api/schedules/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { 'X-Admin-Token': adminToken },
  });
}

export async function requestAiTranslation(
  text: string,
  sourceLanguage: string,
  targetLanguage: string
): Promise<{ translatedText: string; source: 'ai' }> {
  return apiJson('/api/translate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, sourceLanguage, targetLanguage }),
  });
}

export async function requestServerTts(text: string, language: string): Promise<Blob> {
  const res = await fetch('/api/tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, language }),
  });
  if (!res.ok) {
    const errData = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(errData.error || `Server TTS failed (HTTP ${res.status})`);
  }
  return res.blob();
}
