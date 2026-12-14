import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDatabase } from './db.mjs';
import { getEmailProviderConfig, processDueScheduledDeliveries, startScheduler } from './scheduler.mjs';
import {
  cleanText,
  escapeHtml,
  generateSecretToken,
  generateSlug,
  isValidEmail,
  isValidTimezone,
  looksLikeSpam,
  RateLimiter,
  safeEqualHex,
  sha256Hex,
} from './security.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, '..', 'dist');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.json': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2',
};

function sendJson(res, status, data, extraHeaders = {}) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...extraHeaders,
  });
  res.end(body);
}

async function readJsonBody(req, maxBytes = 250_000) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > maxBytes) {
      throw Object.assign(new Error('Request payload too large.'), { statusCode: 413 });
    }
    chunks.push(chunk);
  }
  if (chunks.length === 0) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw Object.assign(new Error('Invalid JSON payload.'), { statusCode: 400 });
  }
}

function getClientIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

function getTranslationConfig() {
  const libreUrl = process.env.LIBRETRANSLATE_URL?.trim();
  const libreKey = process.env.LIBRETRANSLATE_API_KEY?.trim();
  return {
    configured: Boolean(libreUrl),
    libreUrl,
    libreKey,
  };
}

const HF_MMS_MODELS = {
  en: 'facebook/mms-tts-eng',
  tw: 'facebook/mms-tts-aka',
  gaa: 'facebook/mms-tts-gaa',
  ee: 'facebook/mms-tts-ewe',
  dag: 'facebook/mms-tts-dag',
};

function getTtsConfig() {
  const customUrl = process.env.MERRYME_TTS_URL?.trim();
  const hfToken = process.env.HF_TOKEN?.trim();
  return {
    configured: Boolean(customUrl || hfToken),
    mode: customUrl ? 'custom' : hfToken ? 'huggingface-mms' : 'none',
    customUrl,
    hfToken,
  };
}

function validateCardObject(card) {
  if (!card || typeof card !== 'object' || Array.isArray(card)) {
    return { valid: false, error: 'Card payload must be an object.' };
  }
  const title = cleanText(card.title, 140);
  const message = cleanText(card.message, 1200);
  if (!title && !message) {
    return { valid: false, error: 'Please include a greeting headline or message.' };
  }
  if (looksLikeSpam(`${title} ${message}`)) {
    return { valid: false, error: 'Message triggered anti-spam checks.' };
  }
  return { valid: true };
}

export function createMerrymeServer({ dbPath, publicOrigin } = {}) {
  const db = openDatabase(dbPath);
  const rateLimiter = new RateLimiter();
  const origin = publicOrigin || process.env.MERRYME_PUBLIC_ORIGIN || '';

  const enforceRate = (req, res, action, limit, windowMs) => {
    const ip = getClientIp(req);
    const result = rateLimiter.check(`${action}:${ip}`, limit, windowMs);
    if (!result.allowed) {
      sendJson(
        res,
        429,
        { error: 'Too many requests. Please wait a moment and try again.' },
        { 'Retry-After': String(result.retryAfterSec) }
      );
      return false;
    }
    return true;
  };

  const requireAdmin = (req, row) => {
    const token = req.headers['x-admin-token'];
    if (typeof token !== 'string' || !token.trim()) return false;
    return safeEqualHex(sha256Hex(token.trim()), row.admin_token_hash);
  };

  const server = http.createServer(async (req, res) => {
    const urlObj = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const pathname = urlObj.pathname;
    const method = (req.method || 'GET').toUpperCase();

    try {
      // Health & real server capability discovery
      if (method === 'GET' && pathname === '/api/health') {
        const emailCfg = getEmailProviderConfig();
        const transCfg = getTranslationConfig();
        const ttsCfg = getTtsConfig();
        return sendJson(res, 200, {
          ok: true,
          capabilities: {
            sqlite: true,
            groupGreetings: true,
            scheduler: true,
            openGraph: true,
            emailDispatchConfigured: emailCfg.configured,
            emailMode: emailCfg.mode,
            aiTranslationConfigured: transCfg.configured,
            serverTtsConfigured: ttsCfg.configured,
            ttsMode: ttsCfg.mode,
          },
        });
      }

      // Optional server-side Ghanaian & English TTS (MMS-TTS / custom TTS server)
      if (method === 'POST' && pathname === '/api/tts') {
        if (!enforceRate(req, res, 'tts', 20, 60_000)) return;
        const ttsCfg = getTtsConfig();
        const body = await readJsonBody(req, 15_000);
        const text = cleanText(body.text, 600);
        const language = cleanText(body.language, 10) || 'en';

        if (!text) {
          return sendJson(res, 400, { error: 'text is required.' });
        }
        if (!ttsCfg.configured) {
          return sendJson(res, 501, {
            error:
              'Server Ghanaian TTS is not configured (set HF_TOKEN for Meta MMS-TTS or MERRYME_TTS_URL). Record a personal voice note or use device voices.',
            code: 'TTS_NOT_CONFIGURED',
          });
        }

        const targetUrl =
          ttsCfg.mode === 'custom'
            ? ttsCfg.customUrl
            : `https://router.huggingface.co/hf-inference/models/${HF_MMS_MODELS[language] || HF_MMS_MODELS.en}`;
        const headers = { 'Content-Type': 'application/json' };
        if (ttsCfg.mode === 'huggingface-mms' && ttsCfg.hfToken) {
          headers.Authorization = `Bearer ${ttsCfg.hfToken}`;
        }

        const upstream = await fetch(targetUrl, {
          method: 'POST',
          headers,
          body: JSON.stringify(
            ttsCfg.mode === 'custom' ? { text, language } : { inputs: text }
          ),
        });
        if (!upstream.ok) {
          return sendJson(res, 502, {
            error: `TTS provider returned HTTP ${upstream.status}.`,
          });
        }
        const audioBuf = Buffer.from(await upstream.arrayBuffer());
        const contentType = upstream.headers.get('content-type') || 'audio/wav';
        res.writeHead(200, {
          'Content-Type': contentType,
          'Cache-Control': 'no-store',
          'Content-Length': String(audioBuf.length),
        });
        res.end(audioBuf);
        return;
      }

      // Optional external translation bridge
      if (method === 'POST' && pathname === '/api/translate') {
        if (!enforceRate(req, res, 'translate', 20, 60_000)) return;
        const cfg = getTranslationConfig();
        const body = await readJsonBody(req, 20_000);
        const text = cleanText(body.text, 1200);
        const targetLanguage = cleanText(body.targetLanguage, 16);
        const sourceLanguage = cleanText(body.sourceLanguage, 16) || 'en';

        if (!text || !targetLanguage) {
          return sendJson(res, 400, { error: 'text and targetLanguage are required.' });
        }
        if (!cfg.configured) {
          return sendJson(res, 501, {
            error:
              'External AI/machine translation is not configured on this server (set LIBRETRANSLATE_URL). Use verified built-in templates or edit manually.',
            code: 'TRANSLATION_NOT_CONFIGURED',
          });
        }

        const upstream = await fetch(`${cfg.libreUrl.replace(/\/$/, '')}/translate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            q: text,
            source: sourceLanguage,
            target: targetLanguage,
            format: 'text',
            api_key: cfg.libreKey || undefined,
          }),
        });
        if (!upstream.ok) {
          return sendJson(res, 502, {
            error: `Translation provider returned HTTP ${upstream.status}.`,
          });
        }
        const data = await upstream.json();
        return sendJson(res, 200, {
          translatedText: cleanText(data.translatedText, 1200),
          source: 'ai',
        });
      }

      // Publish / create cloud greeting for Group Wishes, Short Links, OG Previews, Scheduling
      if (method === 'POST' && pathname === '/api/greetings') {
        if (!enforceRate(req, res, 'publish', 25, 60_000)) return;
        const body = await readJsonBody(req, 520_000);
        const validation = validateCardObject(body.card);
        if (!validation.valid) {
          return sendJson(res, 400, { error: validation.error });
        }

        const slug = generateSlug();
        const adminToken = generateSecretToken();
        const adminTokenHash = sha256Hex(adminToken);
        const passcode = cleanText(body.passcode, 40);
        const passcodeHash = passcode ? sha256Hex(passcode) : null;
        const now = Date.now();

        const cardToSave = { ...body.card, cloudSlug: slug, updatedAt: now };

        db.prepare(
          `INSERT INTO greetings (
            slug, card_json, admin_token_hash, is_public, passcode_hash,
            group_enabled, group_locked, show_contributor_names, require_moderation,
            created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?)`
        ).run(
          slug,
          JSON.stringify(cardToSave),
          adminTokenHash,
          body.card.isPublic ? 1 : 0,
          passcodeHash,
          body.groupEnabled === false ? 0 : 1,
          body.showContributorNames === false ? 0 : 1,
          body.requireModeration ? 1 : 0,
          now,
          now
        );

        return sendJson(res, 201, {
          slug,
          adminToken,
          publicPath: `/g/${slug}`,
          invitePath: `/g/${slug}?contribute=1`,
        });
      }

      // Match /api/greetings/:slug and nested routes
      const greetMatch = pathname.match(/^\/api\/greetings\/([a-z0-9-]+)(?:\/(.*))?$/i);
      if (greetMatch) {
        const slug = greetMatch[1];
        const sub = greetMatch[2] || '';
        const row = db.prepare('SELECT * FROM greetings WHERE slug = ?').get(slug);
        if (!row) {
          return sendJson(res, 404, { error: 'Greeting not found.' });
        }

        // GET /api/greetings/:slug
        if (method === 'GET' && sub === '') {
          const isCreator = requireAdmin(req, row);
          if (row.passcode_hash && !isCreator) {
            const supplied = cleanText(req.headers['x-greeting-passcode'] || '', 40);
            if (!supplied || !safeEqualHex(sha256Hex(supplied), row.passcode_hash)) {
              return sendJson(res, 401, {
                requiresPasscode: true,
                error: 'This private greeting requires a passcode.',
              });
            }
          }

          const contributions = db
            .prepare(
              `SELECT id, author_name as authorName, show_name as showName, message, status, created_at as createdAt
               FROM group_contributions
               WHERE greeting_slug = ? AND status = 'approved'
               ORDER BY created_at ASC`
            )
            .all(slug)
            .map((c) => ({
              id: c.id,
              authorName: c.showName && row.show_contributor_names ? c.authorName : 'A friend',
              showName: Boolean(c.showName && row.show_contributor_names),
              message: c.message,
              status: c.status,
              createdAt: new Date(c.createdAt).toISOString(),
            }));

          return sendJson(res, 200, {
            slug: row.slug,
            card: JSON.parse(row.card_json),
            settings: {
              isPublic: Boolean(row.is_public),
              hasPasscode: Boolean(row.passcode_hash),
              groupEnabled: Boolean(row.group_enabled),
              groupLocked: Boolean(row.group_locked),
              showContributorNames: Boolean(row.show_contributor_names),
              requireModeration: Boolean(row.require_moderation),
              isFlagged: Boolean(row.is_flagged),
            },
            contributions,
          });
        }

        // PUT /api/greetings/:slug (creator update)
        if (method === 'PUT' && sub === '') {
          if (!requireAdmin(req, row)) {
            return sendJson(res, 403, { error: 'Unauthorized: invalid creator token.' });
          }
          const body = await readJsonBody(req, 520_000);
          const validation = validateCardObject(body.card);
          if (!validation.valid) {
            return sendJson(res, 400, { error: validation.error });
          }
          const now = Date.now();
          const cardToSave = { ...body.card, cloudSlug: slug, updatedAt: now };
          db.prepare('UPDATE greetings SET card_json = ?, is_public = ?, updated_at = ? WHERE slug = ?').run(
            JSON.stringify(cardToSave),
            body.card.isPublic ? 1 : 0,
            now,
            slug
          );
          return sendJson(res, 200, { ok: true, updatedAt: now });
        }

        // PATCH /api/greetings/:slug/privacy
        if (method === 'PATCH' && sub === 'privacy') {
          if (!requireAdmin(req, row)) {
            return sendJson(res, 403, { error: 'Unauthorized: invalid creator token.' });
          }
          const body = await readJsonBody(req, 10_000);
          let nextPassHash = row.passcode_hash;
          if (typeof body.passcode === 'string') {
            const p = cleanText(body.passcode, 40);
            nextPassHash = p ? sha256Hex(p) : null;
          }
          db.prepare(
            `UPDATE greetings SET
              is_public = COALESCE(?, is_public),
              passcode_hash = ?,
              group_enabled = COALESCE(?, group_enabled),
              group_locked = COALESCE(?, group_locked),
              show_contributor_names = COALESCE(?, show_contributor_names),
              require_moderation = COALESCE(?, require_moderation),
              updated_at = ?
             WHERE slug = ?`
          ).run(
            typeof body.isPublic === 'boolean' ? (body.isPublic ? 1 : 0) : null,
            nextPassHash,
            typeof body.groupEnabled === 'boolean' ? (body.groupEnabled ? 1 : 0) : null,
            typeof body.groupLocked === 'boolean' ? (body.groupLocked ? 1 : 0) : null,
            typeof body.showContributorNames === 'boolean'
              ? body.showContributorNames
                ? 1
                : 0
              : null,
            typeof body.requireModeration === 'boolean' ? (body.requireModeration ? 1 : 0) : null,
            Date.now(),
            slug
          );
          return sendJson(res, 200, { ok: true });
        }

        // POST /api/greetings/:slug/contributions (group message submission)
        if (method === 'POST' && sub === 'contributions') {
          if (!enforceRate(req, res, 'contrib', 12, 60_000)) return;
          if (!row.group_enabled) {
            return sendJson(res, 403, { error: 'Group contributions are disabled for this greeting.' });
          }
          if (row.group_locked) {
            return sendJson(res, 423, { error: 'The creator has closed new contributions for this greeting.' });
          }
          const body = await readJsonBody(req, 15_000);
          const authorName = cleanText(body.authorName, 60) || 'A friend';
          const message = cleanText(body.message, 400);
          const showName = body.showName !== false;

          if (message.length < 2) {
            return sendJson(res, 400, { error: 'Please write a short message (at least 2 characters).' });
          }
          if (looksLikeSpam(`${authorName} ${message}`)) {
            return sendJson(res, 400, { error: 'Message was blocked by anti-spam rules.' });
          }

          const id = crypto.randomUUID().slice(0, 12);
          const now = Date.now();
          const status = row.require_moderation ? 'pending' : 'approved';
          db.prepare(
            `INSERT INTO group_contributions (id, greeting_slug, author_name, show_name, message, status, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?)`
          ).run(id, slug, authorName, showName ? 1 : 0, message, status, now);

          return sendJson(res, 201, {
            id,
            status,
            message:
              status === 'pending'
                ? 'Your wish was submitted and is awaiting creator approval.'
                : 'Your wish has been added to the group greeting!',
          });
        }

        // GET /api/greetings/:slug/contributions/all (creator moderation queue)
        if (method === 'GET' && sub === 'contributions/all') {
          if (!requireAdmin(req, row)) {
            return sendJson(res, 403, { error: 'Unauthorized: invalid creator token.' });
          }
          const rows = db
            .prepare(
              `SELECT id, author_name as authorName, show_name as showName, message, status, created_at as createdAt
               FROM group_contributions
               WHERE greeting_slug = ?
               ORDER BY created_at DESC`
            )
            .all(slug);
          return sendJson(res, 200, {
            contributions: rows.map((c) => ({
              ...c,
              showName: Boolean(c.showName),
              createdAt: new Date(c.createdAt).toISOString(),
            })),
          });
        }

        // PATCH or DELETE /api/greetings/:slug/contributions/:contribId
        const contribMatch = sub.match(/^contributions\/([a-z0-9-]+)$/i);
        if (contribMatch) {
          if (!requireAdmin(req, row)) {
            return sendJson(res, 403, { error: 'Unauthorized: invalid creator token.' });
          }
          const contribId = contribMatch[1];
          if (method === 'DELETE') {
            db.prepare('DELETE FROM group_contributions WHERE id = ? AND greeting_slug = ?').run(
              contribId,
              slug
            );
            return sendJson(res, 200, { ok: true });
          }
          if (method === 'PATCH') {
            const body = await readJsonBody(req, 5_000);
            const nextStatus = cleanText(body.status, 16);
            if (!['approved', 'pending', 'hidden'].includes(nextStatus)) {
              return sendJson(res, 400, { error: 'Invalid contribution status.' });
            }
            db.prepare(
              'UPDATE group_contributions SET status = ? WHERE id = ? AND greeting_slug = ?'
            ).run(nextStatus, contribId, slug);
            return sendJson(res, 200, { ok: true });
          }
        }

        // POST /api/greetings/:slug/report (abuse reporting)
        if (method === 'POST' && sub === 'report') {
          if (!enforceRate(req, res, 'report', 5, 300_000)) return;
          const body = await readJsonBody(req, 5_000);
          const reason = cleanText(body.reason, 300);
          if (reason.length < 4) {
            return sendJson(res, 400, { error: 'Please include a brief reason for your report.' });
          }
          db.prepare(
            'INSERT INTO abuse_reports (id, greeting_slug, reason, created_at) VALUES (?, ?, ?, ?)'
          ).run(crypto.randomUUID().slice(0, 12), slug, reason, Date.now());
          db.prepare(
            'UPDATE greetings SET reports_count = reports_count + 1, is_flagged = CASE WHEN reports_count + 1 >= 3 THEN 1 ELSE is_flagged END WHERE slug = ?'
          ).run(slug);
          return sendJson(res, 201, {
            ok: true,
            message: 'Thank you. Your safety report has been recorded.',
          });
        }
      }

      // Scheduled Delivery endpoints
      if (method === 'POST' && pathname === '/api/schedules') {
        if (!enforceRate(req, res, 'schedule', 15, 60_000)) return;
        const body = await readJsonBody(req, 20_000);
        const slug = cleanText(body.slug, 48);
        const row = db.prepare('SELECT * FROM greetings WHERE slug = ?').get(slug);
        if (!row) return sendJson(res, 404, { error: 'Published greeting not found.' });
        if (!requireAdmin(req, row)) {
          return sendJson(res, 403, { error: 'Unauthorized: creator token required to schedule.' });
        }

        const recipientName = cleanText(body.recipientName, 80);
        const channel = body.deliveryChannel === 'email' ? 'email' : 'link';
        const recipientEmail = cleanText(body.recipientEmail, 160);
        const timezone = cleanText(body.timezone, 80) || 'UTC';
        const deliverAtUtc = Number(body.deliverAtUtc);

        if (!recipientName) return sendJson(res, 400, { error: 'Recipient name is required.' });
        if (!isValidTimezone(timezone)) return sendJson(res, 400, { error: 'Invalid IANA timezone.' });
        if (!Number.isFinite(deliverAtUtc) || deliverAtUtc < Date.now() - 60_000) {
          return sendJson(res, 400, { error: 'Scheduled time must be in the future.' });
        }
        if (channel === 'email' && !isValidEmail(recipientEmail)) {
          return sendJson(res, 400, { error: 'Valid recipient email is required for email channel.' });
        }

        const id = crypto.randomUUID().slice(0, 12);
        const now = Date.now();
        db.prepare(
          `INSERT INTO scheduled_deliveries (
            id, greeting_slug, admin_token_hash, recipient_name, recipient_email,
            delivery_channel, timezone, deliver_at_utc, status, status_detail, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'scheduled', ?, ?, ?)`
        ).run(
          id,
          slug,
          row.admin_token_hash,
          recipientName,
          channel === 'email' ? recipientEmail : null,
          channel,
          timezone,
          Math.round(deliverAtUtc),
          'Queued on server scheduler.',
          now,
          now
        );

        await processDueScheduledDeliveries(db, origin);
        const created = db.prepare('SELECT * FROM scheduled_deliveries WHERE id = ?').get(id);
        return sendJson(res, 201, {
          schedule: {
            id: created.id,
            slug: created.greeting_slug,
            recipientName: created.recipient_name,
            recipientEmail: created.recipient_email,
            deliveryChannel: created.delivery_channel,
            timezone: created.timezone,
            deliverAtUtc: created.deliver_at_utc,
            status: created.status,
            statusDetail: created.status_detail,
            deliveredAt: created.delivered_at,
          },
        });
      }

      if (method === 'GET' && pathname === '/api/schedules') {
        const slug = cleanText(urlObj.searchParams.get('slug') || '', 48);
        const row = db.prepare('SELECT * FROM greetings WHERE slug = ?').get(slug);
        if (!row) return sendJson(res, 404, { error: 'Greeting not found.' });
        if (!requireAdmin(req, row)) {
          return sendJson(res, 403, { error: 'Unauthorized: invalid creator token.' });
        }

        await processDueScheduledDeliveries(db, origin);
        const rows = db
          .prepare('SELECT * FROM scheduled_deliveries WHERE greeting_slug = ? ORDER BY deliver_at_utc ASC')
          .all(slug);

        return sendJson(res, 200, {
          schedules: rows.map((s) => ({
            id: s.id,
            slug: s.greeting_slug,
            recipientName: s.recipient_name,
            recipientEmail: s.recipient_email,
            deliveryChannel: s.delivery_channel,
            timezone: s.timezone,
            deliverAtUtc: s.deliver_at_utc,
            status: s.status,
            statusDetail: s.status_detail,
            deliveredAt: s.delivered_at,
          })),
        });
      }

      const schedMatch = pathname.match(/^\/api\/schedules\/([a-z0-9-]+)$/i);
      if (schedMatch && (method === 'PATCH' || method === 'DELETE')) {
        const schedId = schedMatch[1];
        const sched = db.prepare('SELECT * FROM scheduled_deliveries WHERE id = ?').get(schedId);
        if (!sched) return sendJson(res, 404, { error: 'Scheduled delivery not found.' });

        const token = req.headers['x-admin-token'];
        if (typeof token !== 'string' || !safeEqualHex(sha256Hex(token.trim()), sched.admin_token_hash)) {
          return sendJson(res, 403, { error: 'Unauthorized.' });
        }

        if (method === 'DELETE') {
          db.prepare(
            "UPDATE scheduled_deliveries SET status = 'cancelled', status_detail = 'Cancelled by creator.', updated_at = ? WHERE id = ?"
          ).run(Date.now(), schedId);
          return sendJson(res, 200, { ok: true });
        }

        const body = await readJsonBody(req, 10_000);
        const deliverAtUtc = body.deliverAtUtc ? Number(body.deliverAtUtc) : sched.deliver_at_utc;
        const timezone = body.timezone ? cleanText(body.timezone, 80) : sched.timezone;
        const recipientName = body.recipientName ? cleanText(body.recipientName, 80) : sched.recipient_name;

        if (!isValidTimezone(timezone)) return sendJson(res, 400, { error: 'Invalid timezone.' });
        if (!Number.isFinite(deliverAtUtc) || deliverAtUtc < Date.now() - 60_000) {
          return sendJson(res, 400, { error: 'Scheduled time must be in the future.' });
        }

        db.prepare(
          `UPDATE scheduled_deliveries
           SET recipient_name = ?, timezone = ?, deliver_at_utc = ?, status = 'scheduled',
               status_detail = 'Rescheduled by creator.', updated_at = ?
           WHERE id = ?`
        ).run(recipientName, timezone, Math.round(deliverAtUtc), Date.now(), schedId);

        return sendJson(res, 200, { ok: true });
      }

      // Dynamic Open Graph route /g/:slug
      const publicPageMatch = pathname.match(/^\/g\/([a-z0-9-]+)$/i);
      if (method === 'GET' && publicPageMatch) {
        const slug = publicPageMatch[1];
        const row = db.prepare('SELECT * FROM greetings WHERE slug = ?').get(slug);
        const indexPath = path.join(DIST_DIR, 'index.html');
        if (!fs.existsSync(indexPath)) {
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(
            `<!doctype html><html><body><p>MERRYME API running. Build frontend with <code>npm run build</code> or visit Vite dev server at <code>/?g=${escapeHtml(slug)}</code>.</p></body></html>`
          );
          return;
        }

        let html = fs.readFileSync(indexPath, 'utf8');
        if (row) {
          let ogTitle = 'MERRYME — Someone sent you a Christmas greeting';
          let ogDesc = 'Open your interactive animated greeting card on MERRYME.';
          if (!row.passcode_hash) {
            try {
              const card = JSON.parse(row.card_json);
              ogTitle = `${card.title || 'Christmas Greeting'}${card.recipientName ? ` — For ${card.recipientName}` : ''}`;
              ogDesc = card.senderName
                ? `From ${card.senderName}: ${cleanText(card.message, 140)}`
                : cleanText(card.message, 140) || ogDesc;
            } catch {
              // fallback
            }
          }
          html = html
            .replace(/<title>.*?<\/title>/, `<title>${escapeHtml(ogTitle)} | MERRYME</title>`)
            .replace(
              /<meta property="og:title" content="[^"]*"\s*\/>/,
              `<meta property="og:title" content="${escapeHtml(ogTitle)}" />`
            )
            .replace(
              /<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/,
              `<meta property="og:description" content="${escapeHtml(ogDesc)}" />`
            );
        }
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(html);
        return;
      }

      // Static dist serving (production mode)
      if (method === 'GET' && fs.existsSync(DIST_DIR)) {
        const safeRel = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
        const candidate = path.resolve(DIST_DIR, safeRel);
        if (candidate.startsWith(DIST_DIR) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
          const ext = path.extname(candidate).toLowerCase();
          res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
          fs.createReadStream(candidate).pipe(res);
          return;
        }
        const spaIndex = path.join(DIST_DIR, 'index.html');
        if (!pathname.startsWith('/api/') && fs.existsSync(spaIndex)) {
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          fs.createReadStream(spaIndex).pipe(res);
          return;
        }
      }

      sendJson(res, 404, { error: 'Not found' });
    } catch (err) {
      const status = err?.statusCode || 500;
      sendJson(res, status, { error: err?.message || 'Internal server error' });
    }
  });

  const schedulerTimer = startScheduler(db, origin);

  return {
    db,
    server,
    close: () => {
      clearInterval(schedulerTimer);
      server.close();
      db.close();
    },
  };
}

// Run standalone if executed directly
const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const port = Number(process.env.PORT || 8787);
  const { server } = createMerrymeServer();
  server.listen(port, () => {
    console.log(`MERRYME server listening on http://localhost:${port}`);
  });
}
