# MERRYME — Deployment & External Configuration Guide

MERRYME is built with **100% free functionality** (no paywalls, no subscriptions, no locked templates). It combines a rich client-side greeting studio with an optional zero-cost **Node.js + SQLite backend (`server/index.mjs`)**.

---

## 1. Two Ways to Run / Deploy MERRYME

### Mode A: Full-Stack Node + SQLite Server (Recommended — Unlocks All Features)
Running `npm run build && npm start` serves the compiled frontend (`dist/`), dynamic Open Graph meta previews (`/g/:slug`), SQLite storage (`node:sqlite`), group wishes & moderation, privacy passcodes, abuse reporting, rate limiting, and the real server-side delivery scheduler.

```bash
npm install
npm run build
npm start
# Serves frontend + API on http://localhost:8787
```

During local development, run the backend and Vite dev server in two terminals:
```bash
npm run server   # API + scheduler on :8787
npm run dev      # Vite frontend on :5173 (proxies /api and /g to :8787)
```

### Mode B: Static-Only Hosting (Vercel / Netlify / Cloudflare Pages)
If deployed purely as static files (`dist/`), all client-side features still work (`#c=...` compressed share links, 5-language verified templates, Web Speech API Read-Aloud, 6 interactive reveals, QR codes, PNG/Video/HTML/Print exports, Undo/Redo, and local Greeting Library). Features that require a running backend (Group Wishes, Scheduled Server Delivery, `/g/:slug` short links, Passcode Locks, and Dynamic OG Previews) automatically detect that the API is offline and display an honest status message.

---

## 2. Environment Variables & External Integrations

All secrets live strictly in server environment variables (never exposed in `src/`):

| Variable | Required? | Purpose |
| --- | --- | --- |
| `PORT` | Optional (default `8787`) | HTTP port for `server/index.mjs`. |
| `MERRYME_DB_PATH` | Optional (default `server/data/merryme.sqlite`) | Path to persistent SQLite database file. |
| `MERRYME_PUBLIC_ORIGIN` | Recommended in prod | Public HTTPS base URL (e.g., `https://merryme.example`) used in scheduled delivery notifications. |
| `RESEND_API_KEY` | Optional | Enables real automated email dispatch for scheduled deliveries via Resend. |
| `MERRYME_FROM_EMAIL` | Optional | Sender address used when `RESEND_API_KEY` is set. |
| `MERRYME_EMAIL_WEBHOOK_URL` | Optional | Alternative HTTP webhook endpoint for custom/SMTP email relay when scheduling email delivery. |
| `LIBRETRANSLATE_URL` | Optional | Base URL of a LibreTranslate instance (self-hosted or hosted) for live `POST /api/translate` AI translations. |
| `LIBRETRANSLATE_API_KEY` | Optional | API key if your `LIBRETRANSLATE_URL` instance requires one. |
| `HF_TOKEN` | Optional | HuggingFace Inference token enabling server-side Meta MMS-TTS (`facebook/mms-tts-aka`, `ewe`, `gaa`, `dag`, `eng`) via `POST /api/tts`. |
| `MERRYME_TTS_URL` | Optional | Custom self-hosted TTS HTTP endpoint (`{ text, language } -> audio/*`) used instead of `HF_TOKEN` when set. |
| `VITE_GA_MEASUREMENT_ID` | Optional (build-time) | Google Analytics 4 Measurement ID (`G-XXXXXXXXXX`). When set at build time, enables privacy-safe GA4 tracking (strips `#c=` / `?c=` greeting tokens, anonymizes IP, respects Do-Not-Track, and tracks `page_view`, `card_reveal`, `template_applied`, `share_clicked`, `export_downloaded`, and `read_aloud_started`). |

### Honest Service Limitations
- **Email / SMS Delivery:** Without `RESEND_API_KEY` or `MERRYME_EMAIL_WEBHOOK_URL` configured on the server, scheduled deliveries still run on the real SQLite scheduler and activate the hosted `/g/:slug` link at the scheduled UTC time, clearly marking email dispatch as `email_not_configured` instead of pretending an email was sent.
- **Read-Aloud (Text-to-Speech):** Uses the user's browser `window.speechSynthesis` and detects real installed OS/browser voices. Many devices ship English voices by default and do not include native Twi, Ga, Ewe, or Dagbani speech synthesis voices; MERRYME inspects `getVoices()` and explicitly reports voice availability rather than faking support. To enable automated Ghanaian TTS, set `HF_TOKEN` (Meta MMS-TTS) or `MERRYME_TTS_URL` on the Node server, or use the built-in **Personal Voice Note** recorder (`MediaRecorder`) to record authentic Twi/Ga/Ewe/Dagbani greetings directly in the browser.
- **Machine Translation:** Verified built-in templates for English, Twi, Ga, Ewe, and Dagbani work offline/out-of-the-box. Live translation of arbitrary custom text requires configuring `LIBRETRANSLATE_URL` on the server and is always labeled **AI-Generated Translation**.

---

## 3. Hosting & Security Headers
- Pre-configured static configs are included in [vercel.json](./vercel.json) and [netlify.toml](./netlify.toml) with strict `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, and `Referrer-Policy`.
- For full-stack Node hosting (Render, Railway, Fly.io, VPS, Docker), ensure a persistent disk volume is mounted at `server/data/` (or `MERRYME_DB_PATH`) so SQLite data persists across restarts, and terminate HTTPS in front of `PORT`.
