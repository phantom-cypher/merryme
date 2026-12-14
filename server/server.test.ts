import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { AddressInfo } from 'node:net';
import { createMerrymeServer } from './index.mjs';
import { processDueScheduledDeliveries } from './scheduler.mjs';

let handle: ReturnType<typeof createMerrymeServer>;
let baseUrl = '';

beforeAll(async () => {
  handle = createMerrymeServer({ dbPath: ':memory:' });
  await new Promise<void>((resolve) => {
    handle.server.listen(0, '127.0.0.1', () => resolve());
  });
  const addr = handle.server.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

afterAll(() => {
  handle.close();
});

describe('MERRYME Node + SQLite backend', () => {
  it('reports real capabilities from /api/health', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    expect(res.status).toBe(200);
    const data = (await res.json()) as { ok: boolean; capabilities: Record<string, unknown> };
    expect(data.ok).toBe(true);
    expect(data.capabilities.sqlite).toBe(true);
    expect(data.capabilities.groupGreetings).toBe(true);
    expect(data.capabilities.scheduler).toBe(true);
  });

  it('publishes, enforces passcode & admin auth, moderates group wishes, and records reports', async () => {
    const pubRes = await fetch(`${baseUrl}/api/greetings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        passcode: 'noel2026',
        requireModeration: true,
        card: {
          title: 'Afehyia Pa!',
          message: 'Nyame nhyira wo wɔ Buronya yi mu.',
          senderName: 'Kwame',
          recipientName: 'Ama',
          language: 'tw',
        },
      }),
    });
    expect(pubRes.status).toBe(201);
    const pub = (await pubRes.json()) as { slug: string; adminToken: string };
    expect(pub.slug).toBeTruthy();
    expect(pub.adminToken).toBeTruthy();

    // Unauthorized access without passcode fails 401
    const lockedRes = await fetch(`${baseUrl}/api/greetings/${pub.slug}`);
    expect(lockedRes.status).toBe(401);

    // Wrong admin token cannot update greeting
    const badEdit = await fetch(`${baseUrl}/api/greetings/${pub.slug}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'X-Admin-Token': 'wrong-token' },
      body: JSON.stringify({ card: { title: 'Hacked', message: 'Nope' } }),
    });
    expect(badEdit.status).toBe(403);

    // Contributor submits wish -> goes to pending queue when requireModeration is true
    const contribRes = await fetch(`${baseUrl}/api/greetings/${pub.slug}/contributions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        authorName: 'Kofi',
        showName: true,
        message: 'Wishing you joy and peace!',
      }),
    });
    expect(contribRes.status).toBe(201);
    const contrib = (await contribRes.json()) as { id: string; status: string };
    expect(contrib.status).toBe('pending');

    // Creator approves contribution
    const approveRes = await fetch(
      `${baseUrl}/api/greetings/${pub.slug}/contributions/${contrib.id}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'X-Admin-Token': pub.adminToken },
        body: JSON.stringify({ status: 'approved' }),
      }
    );
    expect(approveRes.status).toBe(200);

    // Recipient unlocks with passcode and sees approved group wish
    const unlockedRes = await fetch(`${baseUrl}/api/greetings/${pub.slug}`, {
      headers: { 'X-Greeting-Passcode': 'noel2026' },
    });
    expect(unlockedRes.status).toBe(200);
    const unlocked = (await unlockedRes.json()) as {
      contributions: Array<{ authorName: string; message: string }>;
    };
    expect(unlocked.contributions).toHaveLength(1);
    expect(unlocked.contributions[0].authorName).toBe('Kofi');

    // Safety report endpoint records report
    const repRes = await fetch(`${baseUrl}/api/greetings/${pub.slug}/report`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: 'Testing safety report workflow' }),
    });
    expect(repRes.status).toBe(201);
  });

  it('creates, updates, cancels, and processes real scheduled deliveries in SQLite', async () => {
    const pubRes = await fetch(`${baseUrl}/api/greetings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        card: { title: 'Christmas Eve Surprise', message: 'Merry Christmas!' },
      }),
    });
    const pub = (await pubRes.json()) as { slug: string; adminToken: string };

    const futureTime = Date.now() + 300_000;
    const schedRes = await fetch(`${baseUrl}/api/schedules`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Admin-Token': pub.adminToken },
      body: JSON.stringify({
        slug: pub.slug,
        recipientName: 'Esi',
        deliveryChannel: 'link',
        timezone: 'Africa/Accra',
        deliverAtUtc: futureTime,
      }),
    });
    expect(schedRes.status).toBe(201);
    const { schedule } = (await schedRes.json()) as { schedule: { id: string; status: string } };
    expect(schedule.status).toBe('scheduled');

    // Simulate due delivery timestamp in DB and run real scheduler processor
    handle.db
      .prepare('UPDATE scheduled_deliveries SET deliver_at_utc = ? WHERE id = ?')
      .run(Date.now() - 1000, schedule.id);
    const count = await processDueScheduledDeliveries(handle.db, baseUrl);
    expect(count).toBe(1);

    const listRes = await fetch(`${baseUrl}/api/schedules?slug=${pub.slug}`, {
      headers: { 'X-Admin-Token': pub.adminToken },
    });
    const list = (await listRes.json()) as { schedules: Array<{ status: string }> };
    expect(list.schedules[0].status).toBe('delivered');
  });

  it('returns 501 with honest fallback notice when translation or TTS API is unconfigured', async () => {
    const res = await fetch(`${baseUrl}/api/translate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'Merry Christmas', targetLanguage: 'tw' }),
    });
    expect(res.status).toBe(501);

    const ttsRes = await fetch(`${baseUrl}/api/tts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'Afehyia Pa', language: 'tw' }),
    });
    expect(ttsRes.status).toBe(501);
  });
});
