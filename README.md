# MERRYME — Christmas 2026 & New Year 2027 Greeting Card Studio

**MERRYME** is a 100% free, zero-paywall, static web application for creating, customizing, animating, sharing, and downloading Christmas 2026 messages and New Year 2027 wishes.

Every theme, animation effect, sound chime, saved draft vault, keepsake PNG download, and sharing channel is unlocked for everyone with **no premium tiers, no paywalls, no payment integrations, and no accounts required**.

---

## Key Features

- **5 Midnight & Holiday Themes**: *Midnight Gold*, *Evergreen Glow*, *Fireworks Gala*, *Crimson Velvet*, and *Aurora Frost*.
- **4 Real-Time Sky Animation Effects**: *Snowfall & Fireworks*, *Midnight Fireworks*, *Silent Snowfall*, and *Golden Confetti* (plus click-anywhere interactive fireworks).
- **3 Card Typography Styles**: *Classic Editorial Serif*, *Royal Festive Display*, and *Clean Modern Sans*.
- **Full Personalization**: Occasion selector (*Both Holidays*, *Christmas*, *New Year 2027*), recipient & sender names, 8 wax-seal emblems, curated **Inspire Me** message templates across 5 relationship tones, and an optional `P.S.` postscript line.
- **Recipient Wax-Seal Envelope Reveal (`?w=...`)**: Recipients open a sealed midnight envelope, tap the golden seal to trigger fireworks and optional synthesized Web Audio holiday chimes, and can reply directly with **Send a Wish Back**.
- **High-Resolution Offline PNG Downloads**: Export either a **1200×1480 Portrait Card** or **1600×900 Widescreen/Story** PNG rendered locally via HTML5 Canvas.
- **Browser-Private Saved Wishes (`localStorage`)**: Save drafts or received cards locally on your device, copy their links, reload them into the editor, or delete them.
- **Multi-Channel Sharing**: Copy link, WhatsApp, Telegram, SMS, Email (`mailto:`), and native OS Share Sheet (`navigator.share`).

---

## Architecture: Fast, Secure & Scalable

- **Zero-Build Static Stack**: Pure HTML, CSS, and vanilla JavaScript (`index.html`, `styles.css`, `app.js`). No frameworks, bundlers, or external runtime scripts.
- **Infinitely Scalable Stateless Links**: Wishes are UTF-8 encoded into Base64URL (`?w=...`) directly inside the link. Because no database read/write happens per card, the site can be cached on any global CDN edge and serve millions of holiday visitors for free.
- **XSS & Payload Hardening**:
  - All user-provided strings (`r`, `s`, `m`, `p`) are length-clamped and rendered strictly via `.textContent` (never `innerHTML`).
  - Themes, occasions, fonts, emblems, and animation effects are enforced against strict allowlists (`sanitizePayload` / `decodeWish`), and `?w=` tokens are capped at `4096` characters.
  - Content Security Policy (CSP) is enforced via `<meta http-equiv="Content-Security-Policy">` and full HTTP security headers are provided in `_headers` (Netlify / Cloudflare Pages) and `vercel.json` (Vercel).

---

## Functionality Requiring Deployment or External Configuration

MERRYME is designed so the entire card studio works immediately with zero servers or API keys. Below is the exact boundary between what works locally, what requires static hosting, and what would require external services if extended later.

### 1. Works 100% Locally (Zero Deployment or Configuration)
- Creating, editing, and live-previewing cards
- All 5 themes, 4 sky animations, 3 typography styles, and synthesized Web Audio chimes
- Previewing the wax-seal envelope reveal (`Preview Reveal`)
- Downloading **Card PNG** (`1200×1480`) and **Story/Wide PNG** (`1600×900`)
- Saving, loading, and deleting wishes in the **Saved Wishes** drawer (`localStorage`)

### 2. Requires Static HTTPS Deployment (Free Hosting, No API Keys)
Deploy the `d:\merryme` folder to any static host (Netlify Drop, Cloudflare Pages, Vercel, or GitHub Pages) to enable:
1. **Publicly Accessible Shareable Links (`?w=...`)**: Links generated on `localhost` or `file://` only resolve on your own computer. Deploying to a public domain lets anyone on WhatsApp, Telegram, SMS, or email open your card.
2. **HTTPS-Gated Browser APIs**:
   - `navigator.clipboard.writeText` (modern one-tap clipboard copy)
   - `navigator.share` (native mobile/desktop share sheet)
   - Note: Both degrade gracefully to `document.execCommand('copy')` or remain hidden on non-HTTPS origins.
3. **HTTP Security Response Headers (`_headers`, `vercel.json`)**: Headers like `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Permissions-Policy`, and `frame-ancestors 'none'` in CSP are only applied by a web server/CDN (not when opening `index.html` via `file://`).
4. **Static Social Link Preview Image (`og:image`)**:
   - In `index.html`, `<meta property="og:image" content="og-preview.svg" />` uses a relative path. Social platforms (WhatsApp, Facebook, X, LinkedIn) often require an **absolute HTTPS URL** (and prefer PNG over SVG for maximum compatibility). After deploying to e.g. `https://merryme.example.com`, convert or export a PNG preview image and update `og:image` to `https://merryme.example.com/og-preview.png`.

### 3. Requires External Backend / Configuration (Optional Future Extensions — Not Required Today)
The following features are intentionally omitted to keep MERRYME 100% free, serverless, and zero-config, and would require external services if you ever decide to add them:
- **Dynamic Per-Card Social Preview Thumbnails**: Because `?w=...` is decoded in client-side JavaScript, social link crawlers show the default `og:title` / `og:image`. Personalizing social preview cards per recipient requires an Edge Function or SSR endpoint.
- **Automated Server-Side Email / SMS Delivery**: Currently, Email (`mailto:`) and SMS (`sms:`) open the user's own mail/messaging app with pre-filled text. Sending emails/SMS directly from the browser without user interaction requires a server API key (e.g., Resend, SendGrid, Postmark, or Twilio).
- **Shortened URLs (`/c/abc123`) or Public Wishes Wall**: Requires a persistent database/KV store (e.g., Cloudflare KV, Supabase, or Firebase).
- **Offline Google Fonts**: `index.html` loads `Cinzel`, `Cormorant Garamond`, `Great Vibes`, and `Plus Jakarta Sans` from `fonts.googleapis.com` with system serif/sans fallbacks; self-hosting `.woff2` font files is only needed if deploying in an air-gapped network.

---

## Local Preview & Free Deployment

### Run Locally
```bash
cd d:\merryme
python -m http.server 8127
```
Then open `http://localhost:8127`.

### Deploy Free in Seconds
- **Cloudflare Pages**: Connect your repo or upload the `merryme` directory (`_headers` is picked up automatically).
- **Netlify Drop**: Drag and drop `d:\merryme` onto `https://app.netlify.com/drop` (`_headers` is picked up automatically).
- **Vercel**: Run `vercel --prod` inside `d:\merryme` (`vercel.json` configures headers automatically).
- **GitHub Pages**: Push `d:\merryme` to a repository and enable **Pages** in repository settings.
