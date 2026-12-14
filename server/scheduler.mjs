import { cleanText } from './security.mjs';

export function getEmailProviderConfig() {
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const webhookUrl = process.env.MERRYME_EMAIL_WEBHOOK_URL?.trim();
  const fromEmail = process.env.MERRYME_FROM_EMAIL?.trim() || 'MERRYME <greetings@merryme.local>';
  return {
    configured: Boolean(resendKey || webhookUrl),
    mode: resendKey ? 'resend' : webhookUrl ? 'webhook' : 'none',
    resendKey,
    webhookUrl,
    fromEmail,
  };
}

export async function processDueScheduledDeliveries(db, publicOrigin = '') {
  const now = Date.now();
  const dueRows = db
    .prepare(
      `SELECT s.*, g.card_json
       FROM scheduled_deliveries s
       JOIN greetings g ON g.slug = s.greeting_slug
       WHERE s.status = 'scheduled' AND s.deliver_at_utc <= ?
       ORDER BY s.deliver_at_utc ASC
       LIMIT 25`
    )
    .all(now);

  if (dueRows.length === 0) return 0;

  const emailConfig = getEmailProviderConfig();
  const updateStmt = db.prepare(
    `UPDATE scheduled_deliveries
     SET status = ?, status_detail = ?, delivered_at = ?, updated_at = ?
     WHERE id = ?`
  );

  let processed = 0;

  for (const row of dueRows) {
    const shareLink = publicOrigin
      ? `${publicOrigin.replace(/\/$/, '')}/g/${row.greeting_slug}`
      : `/g/${row.greeting_slug}`;

    if (row.delivery_channel === 'email') {
      if (!emailConfig.configured) {
        updateStmt.run(
          'email_not_configured',
          `Email dispatch requires RESEND_API_KEY or MERRYME_EMAIL_WEBHOOK_URL in server env. Hosted greeting link activated at ${shareLink}.`,
          now,
          now,
          row.id
        );
        processed += 1;
        continue;
      }

      try {
        let cardTitle = 'You received a MERRYME Christmas Greeting';
        let senderName = 'Someone special';
        try {
          const parsed = JSON.parse(row.card_json);
          if (parsed?.title) cardTitle = cleanText(parsed.title, 120);
          if (parsed?.senderName) senderName = cleanText(parsed.senderName, 80);
        } catch {
          // Ignore malformed JSON fallback
        }

        if (emailConfig.mode === 'resend') {
          const res = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${emailConfig.resendKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              from: emailConfig.fromEmail,
              to: [row.recipient_email],
              subject: `${cardTitle} — from ${senderName}`,
              text: `Hi ${row.recipient_name},\n\n${senderName} scheduled a MERRYME greeting for you!\nOpen it here: ${shareLink}\n`,
            }),
          });
          if (!res.ok) {
            throw new Error(`Email provider responded with HTTP ${res.status}`);
          }
        } else if (emailConfig.mode === 'webhook' && emailConfig.webhookUrl) {
          const res = await fetch(emailConfig.webhookUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              to: row.recipient_email,
              recipientName: row.recipient_name,
              senderName,
              subject: cardTitle,
              greetingUrl: shareLink,
              scheduledId: row.id,
            }),
          });
          if (!res.ok) {
            throw new Error(`Email webhook responded with HTTP ${res.status}`);
          }
        }

        updateStmt.run(
          'email_sent',
          `Email delivered to ${row.recipient_email} via ${emailConfig.mode}.`,
          now,
          now,
          row.id
        );
      } catch (err) {
        updateStmt.run(
          'delivery_failed',
          err instanceof Error ? err.message : 'Email dispatch failed.',
          now,
          now,
          row.id
        );
      }
      processed += 1;
    } else {
      updateStmt.run(
        'delivered',
        `Scheduled greeting link activated at ${new Date(now).toISOString()} (${row.timezone}).`,
        now,
        now,
        row.id
      );
      processed += 1;
    }
  }

  return processed;
}

export function startScheduler(db, publicOrigin = '', intervalMs = 15000) {
  const timer = setInterval(() => {
    void processDueScheduledDeliveries(db, publicOrigin);
  }, intervalMs);
  if (typeof timer.unref === 'function') {
    timer.unref();
  }
  return timer;
}
