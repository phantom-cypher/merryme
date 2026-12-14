/* ============================================================
   MERRYME — Free Christmas 2026 & New Year 2027 Engine
   100% client-side, stateless sharing, XSS-safe DOM rendering
   ============================================================ */

(() => {
  'use strict';

  const STORAGE_KEY = 'merryme_saved_wishes_v1';
  const MAX_SAVED = 25;
  const MAX_TOKEN_LEN = 4096;

  const OCCASION_LABELS = {
    both: 'Merry Christmas & Happy New Year 2027',
    christmas: 'Merry Christmas 2026',
    newyear: 'Happy New Year 2027',
  };

  const ALLOWED_EMBLEMS = new Set(['✦', '🎄', '🎆', '🥂', '❄️', '🎁', '🕊️', '🔔']);
  const ALLOWED_EFFECTS = new Set(['snow-fireworks', 'fireworks', 'snow', 'confetti']);
  const ALLOWED_FONTS = new Set(['classic', 'royal', 'modern']);

  const THEME_PALETTES = {
    'midnight-gold': {
      bgTop: '#0d1942',
      bgMid: '#060c22',
      bgBot: '#0c1738',
      glow: 'rgba(246, 216, 137, 0.22)',
      accent: '#f6d889',
      text: '#f5efe2',
    },
    'winter-emerald': {
      bgTop: '#0b342e',
      bgMid: '#051a18',
      bgBot: '#0a2d28',
      glow: 'rgba(167, 243, 208, 0.18)',
      accent: '#f6d889',
      text: '#f2f7f4',
    },
    'fireworks-gala': {
      bgTop: '#241457',
      bgMid: '#0b0824',
      bgBot: '#1d1045',
      glow: 'rgba(244, 114, 182, 0.22)',
      accent: '#fbd38d',
      text: '#f9f3ff',
    },
    'crimson-velvet': {
      bgTop: '#4c0e20',
      bgMid: '#23060f',
      bgBot: '#3d0b1a',
      glow: 'rgba(246, 216, 137, 0.20)',
      accent: '#f6d889',
      text: '#fdf4f2',
    },
    'aurora-frost': {
      bgTop: '#0f2842',
      bgMid: '#071220',
      bgBot: '#122f4a',
      glow: 'rgba(125, 211, 252, 0.22)',
      accent: '#bae6fd',
      text: '#f0f9ff',
    },
  };

  const WISH_TEMPLATES = {
    warm: {
      both: [
        'May the quiet magic of Christmas fill your home with peace, and may every midnight firework welcome a 2027 overflowing with joy, health, and bright new beginnings.',
        'Wishing you twinkling Christmas lights, cozy memories with the people you love, and a fearless, radiant journey through every chapter of 2027.',
        'May this Christmas wrap your heart in gratitude and warmth, and may the New Year bring gentle mornings, bold dreams, and blessings without end.',
      ],
      christmas: [
        'May the wonder of Christmas brighten every corner of your home and leave lasting warmth in your heart all season long.',
        'Wishing you a peaceful Christmas Eve, laughter around the table, and moments of pure magic under the winter stars.',
      ],
      newyear: [
        'As the clock strikes midnight, here is to 365 days of fresh courage, unexpected blessings, and unforgettable memories in 2027!',
        'Leaving worries behind and stepping into 2027 with hope, health, and endless reasons to celebrate.',
      ],
    },
    family: {
      both: [
        'No gift under the tree could ever compare to having family like you. Wishing our whole family a cozy Christmas and a healthy, blessed 2027 together!',
        'Across every mile and every table we share, thank you for being my favorite part of every year. Merry Christmas and a joyful New Year 2027!',
      ],
      christmas: [
        'Home feels brightest wherever you are. Wishing you a warm, laughter-filled Christmas surrounded by love and comfort.',
      ],
      newyear: [
        'Grateful for every moment we shared in 2026, and so excited for all the memories waiting for our family in 2027!',
      ],
    },
    friends: {
      both: [
        'To late-night laughs, unforgettable adventures, and friendship that shines brighter than any holiday lights—Merry Christmas and cheers to owning 2027!',
        'Thanks for making 2026 infinitely better just by being in it. Wishing you a magical Christmas and a legendary New Year ahead!',
      ],
      christmas: [
        'Sending you hot cocoa vibes, zero holiday stress, and all the Christmas cheer you can carry!',
      ],
      newyear: [
        'Pop the confetti—2027 is ours! Wishing you bold wins, good health, and plenty more reasons for us to celebrate.',
      ],
    },
    romantic: {
      both: [
        'Under the winter stars and midnight fireworks, my favorite wish for Christmas and 2027 is simple: more moments, more laughter, and more life with you.',
        'You made 2026 my favorite year yet. Merry Christmas, my love—I cannot wait to welcome 2027 hand in hand with you.',
      ],
      christmas: [
        'All I wanted for Christmas was already mine the moment I met you. Wishing you the coziest, sweetest Christmas.',
      ],
      newyear: [
        'Every midnight countdown means more when I get to step into a brand-new year beside you. Happy 2027, my heart!',
      ],
    },
    professional: {
      both: [
        'Thank you for a wonderful year of collaboration and shared milestones. Wishing you and yours a restful Christmas and great success throughout 2027!',
        'Warmest season’s greetings! May you enjoy a peaceful holiday break and enter 2027 energized for new achievements and growth.',
      ],
      christmas: [
        'Wishing you a joyful Christmas holiday filled with well-deserved rest, warmth, and celebration.',
      ],
      newyear: [
        'Here is to new opportunities, rewarding partnerships, and shared success in 2027. Happy New Year!',
      ],
    },
  };

  // Application State
  const state = {
    occasion: 'both',
    theme: 'midnight-gold',
    effect: 'snow-fireworks',
    font: 'classic',
    recipient: '',
    sender: '',
    emblem: '✦',
    message: WISH_TEMPLATES.warm.both[0],
    ps: '',
    category: 'warm',
    templateIndex: 0,
    soundEnabled: false,
    activeEffectOverride: null,
  };

  // DOM References
  const els = {
    studioView: document.getElementById('studio-view'),
    revealView: document.getElementById('reveal-view'),
    envelopeStage: document.getElementById('envelope-stage'),
    openedStage: document.getElementById('opened-stage'),

    effectSelect: document.getElementById('effect-select'),
    fontSelect: document.getElementById('font-select'),
    recipientInput: document.getElementById('recipient-input'),
    senderInput: document.getElementById('sender-input'),
    messageInput: document.getElementById('message-input'),
    psInput: document.getElementById('ps-input'),
    charCount: document.getElementById('char-count'),

    inspireBtn: document.getElementById('inspire-btn'),
    copyLinkBtn: document.getElementById('copy-link-btn'),
    copyUrlInline: document.getElementById('copy-url-inline'),
    shareUrlInput: document.getElementById('share-url-input'),
    previewRevealBtn: document.getElementById('preview-reveal-btn'),
    saveLocalBtn: document.getElementById('save-local-btn'),
    downloadPortraitBtn: document.getElementById('download-portrait-btn'),
    downloadWideBtn: document.getElementById('download-wide-btn'),
    whatsappShareLink: document.getElementById('whatsapp-share-link'),
    telegramShareLink: document.getElementById('telegram-share-link'),
    smsShareLink: document.getElementById('sms-share-link'),
    emailShareLink: document.getElementById('email-share-link'),
    nativeShareBtn: document.getElementById('native-share-btn'),
    localOriginNotice: document.getElementById('local-origin-notice'),

    previewCard: document.getElementById('preview-card'),
    previewEmblem: document.getElementById('preview-emblem'),
    previewOccasion: document.getElementById('preview-occasion'),
    previewRecipient: document.getElementById('preview-recipient'),
    previewMessage: document.getElementById('preview-message'),
    previewPs: document.getElementById('preview-ps'),
    previewSender: document.getElementById('preview-sender'),

    envelopeRecipient: document.getElementById('envelope-recipient'),
    envelopeSender: document.getElementById('envelope-sender'),
    envelopeEmblem: document.getElementById('envelope-emblem'),
    openEnvelopeBtn: document.getElementById('open-envelope-btn'),

    revealCard: document.getElementById('reveal-card'),
    revealEmblem: document.getElementById('reveal-emblem'),
    revealOccasion: document.getElementById('reveal-occasion'),
    revealRecipient: document.getElementById('reveal-recipient'),
    revealMessage: document.getElementById('reveal-message'),
    revealPs: document.getElementById('reveal-ps'),
    revealSender: document.getElementById('reveal-sender'),
    replyWishBtn: document.getElementById('reply-wish-btn'),
    revealDownloadBtn: document.getElementById('reveal-download-btn'),
    revealSaveBtn: document.getElementById('reveal-save-btn'),
    backToStudioBtn: document.getElementById('back-to-studio-btn'),

    countdownXmas: document.getElementById('countdown-xmas'),
    countdownNy: document.getElementById('countdown-ny'),
    launchFireworkBtn: document.getElementById('launch-firework-btn'),
    soundToggleBtn: document.getElementById('sound-toggle-btn'),
    soundIcon: document.getElementById('sound-icon'),
    soundLabel: document.getElementById('sound-label'),
    brandHome: document.getElementById('brand-home'),

    savedDrawerBtn: document.getElementById('saved-drawer-btn'),
    savedCount: document.getElementById('saved-count'),
    savedModal: document.getElementById('saved-modal'),
    closeSavedBtn: document.getElementById('close-saved-btn'),
    savedList: document.getElementById('saved-list'),

    openDeployBtn: document.getElementById('open-deploy-btn'),
    deployModal: document.getElementById('deploy-modal'),
    closeDeployBtn: document.getElementById('close-deploy-btn'),

    toast: document.getElementById('toast'),
  };

  /* ============================================================
     Sanitization & UTF-8 Safe Base64URL Serialization
     ============================================================ */
  function clampString(val, maxLen) {
    return typeof val === 'string' ? val.trim().slice(0, maxLen) : '';
  }

  function sanitizePayload(raw) {
    const o = OCCASION_LABELS[raw.o] ? raw.o : 'both';
    const t = THEME_PALETTES[raw.t] ? raw.t : 'midnight-gold';
    const fx = ALLOWED_EFFECTS.has(raw.fx) ? raw.fx : 'snow-fireworks';
    const f = ALLOWED_FONTS.has(raw.f) ? raw.f : 'classic';
    const e = ALLOWED_EMBLEMS.has(raw.e) ? raw.e : '✦';
    const r = clampString(raw.r, 48);
    const s = clampString(raw.s, 48);
    const m = clampString(raw.m, 380) || WISH_TEMPLATES.warm.both[0];
    const p = clampString(raw.p, 90);
    return { o, t, fx, f, e, r, s, m, p };
  }

  function encodeWish(payload) {
    const clean = sanitizePayload(payload);
    const json = JSON.stringify(clean);
    const bytes = new TextEncoder().encode(json);
    let binary = '';
    for (let i = 0; i < bytes.length; i += 1) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function decodeWish(token) {
    if (!token || typeof token !== 'string' || token.length > MAX_TOKEN_LEN) return null;
    if (!/^[A-Za-z0-9\-_]+$/.test(token)) return null;
    try {
      const normalized = token.replace(/-/g, '+').replace(/_/g, '/');
      const pad = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
      const binary = atob(normalized + pad);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) {
        bytes[i] = binary.charCodeAt(i);
      }
      const parsed = JSON.parse(new TextDecoder().decode(bytes));
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
      return sanitizePayload(parsed);
    } catch {
      return null;
    }
  }

  function currentPayload() {
    return sanitizePayload({
      o: state.occasion,
      t: state.theme,
      fx: state.effect,
      f: state.font,
      r: state.recipient,
      s: state.sender,
      m: state.message,
      p: state.ps,
      e: state.emblem,
    });
  }

  function buildShareUrl(payload = currentPayload()) {
    const token = encodeWish(payload);
    const base = window.location.href.split('?')[0].split('#')[0];
    return `${base}?w=${token}`;
  }

  /* ============================================================
     Local Saved Wishes Vault (Browser-Private Storage)
     ============================================================ */
  function readSavedWishes() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  }

  function writeSavedWishes(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, MAX_SAVED)));
    } catch {
      showToast('Storage full or disabled in this browser.');
    }
    updateSavedBadge();
  }

  function updateSavedBadge() {
    els.savedCount.textContent = String(readSavedWishes().length);
  }

  function saveWishToVault(payload) {
    const clean = sanitizePayload(payload);
    const list = readSavedWishes();
    list.unshift({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      savedAt: new Date().toISOString(),
      data: clean,
    });
    writeSavedWishes(list);
    showToast('💾 Saved to your browser wish list!');
  }

  function renderSavedModal() {
    const list = readSavedWishes();
    els.savedList.replaceChildren();

    if (list.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'saved-item__msg';
      empty.textContent = 'No saved wishes yet. Craft a card and click "Save Draft" or save a received card!';
      els.savedList.appendChild(empty);
      return;
    }

    list.forEach((entry) => {
      const item = document.createElement('div');
      item.className = 'saved-item';

      const top = document.createElement('div');
      top.className = 'saved-item__top';

      const title = document.createElement('span');
      title.className = 'saved-item__title';
      const to = entry.data?.r || 'Friend';
      const from = entry.data?.s || 'Someone Special';
      title.textContent = `${entry.data?.e || '✦'} For ${to} (from ${from})`;

      const meta = document.createElement('span');
      meta.className = 'saved-item__meta';
      meta.textContent = new Date(entry.savedAt).toLocaleDateString();

      top.append(title, meta);

      const msg = document.createElement('p');
      msg.className = 'saved-item__msg';
      const fullMsg = entry.data?.m || '';
      msg.textContent = fullMsg.length > 110 ? `${fullMsg.slice(0, 110)}…` : fullMsg;

      const actions = document.createElement('div');
      actions.className = 'saved-item__actions';

      const loadBtn = document.createElement('button');
      loadBtn.type = 'button';
      loadBtn.className = 'mini-btn';
      loadBtn.textContent = 'Load in Editor';
      loadBtn.addEventListener('click', () => {
        applyPayloadToStudio(entry.data);
        closeModal(els.savedModal);
        showStudioView();
        showToast('✨ Wish loaded into editor!');
      });

      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'mini-btn';
      copyBtn.textContent = 'Copy Link';
      copyBtn.addEventListener('click', () => {
        copyText(buildShareUrl(entry.data), '✨ Saved wish link copied!');
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'mini-btn mini-btn--danger';
      delBtn.textContent = 'Delete';
      delBtn.addEventListener('click', () => {
        const updated = readSavedWishes().filter((x) => x.id !== entry.id);
        writeSavedWishes(updated);
        renderSavedModal();
      });

      actions.append(loadBtn, copyBtn, delBtn);
      item.append(top, msg, actions);
      els.savedList.appendChild(item);
    });
  }

  /* ============================================================
     Toast Notifications & Clipboard
     ============================================================ */
  let toastTimer = null;
  function showToast(text) {
    els.toast.textContent = text;
    els.toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.classList.remove('is-visible');
    }, 2600);
  }

  async function copyText(text, successMsg = '✨ Shareable MERRYME link copied!') {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        showToast(successMsg);
        return;
      }
    } catch {
      // Fallback below
    }
    els.shareUrlInput.value = text;
    els.shareUrlInput.select();
    try {
      document.execCommand('copy');
      showToast(successMsg);
    } catch {
      showToast('Link selected — press Ctrl+C / Cmd+C to copy.');
    }
  }

  /* ============================================================
     Web Audio Synthesizer (Zero External Audio Dependencies)
     ============================================================ */
  let audioCtx = null;

  function ensureAudioCtx() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playHolidayChime() {
    if (!state.soundEnabled) return;
    const ctx = ensureAudioCtx();
    if (!ctx) return;

    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
    const now = ctx.currentTime;
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.1);

      gain.gain.setValueAtTime(0.0001, now + idx * 0.1);
      gain.gain.exponentialRampToValueAtTime(0.09, now + idx * 0.1 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.1 + 1.05);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.1);
      osc.stop(now + idx * 0.1 + 1.1);
    });
  }

  function playFireworkPop() {
    if (!state.soundEnabled) return;
    const ctx = ensureAudioCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    const bufferSize = Math.floor(ctx.sampleRate * 0.16);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i += 1) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.035));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 980;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.075, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }

  /* ============================================================
     UI Synchronization
     ============================================================ */
  function applyCardClasses(cardEl, themeKey, fontKey) {
    cardEl.classList.remove(
      'theme--midnight-gold',
      'theme--winter-emerald',
      'theme--fireworks-gala',
      'theme--crimson-velvet',
      'theme--aurora-frost',
      'font--classic',
      'font--royal',
      'font--modern'
    );
    const validTheme = THEME_PALETTES[themeKey] ? themeKey : 'midnight-gold';
    const validFont = ALLOWED_FONTS.has(fontKey) ? fontKey : 'classic';
    cardEl.classList.add(`theme--${validTheme}`, `font--${validFont}`);
  }

  function syncPreviewAndLinks() {
    const recipientDisplay = state.recipient.trim() || 'Friend';
    const senderDisplay = state.sender.trim() || 'Someone Special';
    const messageDisplay = state.message.trim() || WISH_TEMPLATES.warm.both[0];
    const psDisplay = state.ps.trim();
    const occasionDisplay = OCCASION_LABELS[state.occasion] || OCCASION_LABELS.both;

    els.previewEmblem.textContent = state.emblem;
    els.previewOccasion.textContent = occasionDisplay;
    els.previewRecipient.textContent = recipientDisplay;
    els.previewMessage.textContent = messageDisplay;
    els.previewSender.textContent = senderDisplay;

    if (psDisplay) {
      els.previewPs.textContent = `P.S. ${psDisplay}`;
      els.previewPs.classList.remove('is-hidden');
    } else {
      els.previewPs.classList.add('is-hidden');
    }

    applyCardClasses(els.previewCard, state.theme, state.font);
    els.charCount.textContent = String(els.messageInput.value.length);

    const shareUrl = buildShareUrl();
    els.shareUrlInput.value = shareUrl;

    const shareText = `✨ ${occasionDisplay}! ${senderDisplay} sent a MERRYME holiday wish for ${recipientDisplay}. Open your card: ${shareUrl}`;
    els.whatsappShareLink.href = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
    els.telegramShareLink.href = `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(`✨ ${occasionDisplay} — from ${senderDisplay}`)}`;
    els.smsShareLink.href = `sms:?&body=${encodeURIComponent(shareText)}`;

    const emailSubject = `${occasionDisplay} — A MERRYME Wish for ${recipientDisplay}`;
    const emailBody = `Hi ${recipientDisplay},\n\n${senderDisplay} created a personalized animated Christmas & New Year greeting card for you on MERRYME.\n\nOpen your wish here:\n${shareUrl}\n\nWarmest wishes,\n${senderDisplay}`;
    els.emailShareLink.href = `mailto:?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`;
  }

  function applyPayloadToStudio(data) {
    const clean = sanitizePayload(data);
    state.occasion = clean.o;
    state.theme = clean.t;
    state.effect = clean.fx;
    state.font = clean.f;
    state.emblem = clean.e;
    state.recipient = clean.r;
    state.sender = clean.s;
    state.message = clean.m;
    state.ps = clean.p;

    els.recipientInput.value = state.recipient;
    els.senderInput.value = state.sender;
    els.messageInput.value = state.message;
    els.psInput.value = state.ps;
    els.effectSelect.value = state.effect;
    els.fontSelect.value = state.font;

    document.querySelectorAll('[data-occasion]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.occasion === state.occasion);
    });
    document.querySelectorAll('[data-theme]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.theme === state.theme);
    });
    document.querySelectorAll('[data-emblem]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.emblem === state.emblem);
    });

    syncPreviewAndLinks();
  }

  function populateRevealCard(rawWish, isPreview) {
    const wishData = sanitizePayload(rawWish);
    const recipient = wishData.r || 'Friend';
    const sender = wishData.s || 'Someone Special';

    els.envelopeRecipient.textContent = recipient;
    els.envelopeSender.textContent = sender;
    els.envelopeEmblem.textContent = wishData.e;

    els.revealEmblem.textContent = wishData.e;
    els.revealOccasion.textContent = OCCASION_LABELS[wishData.o];
    els.revealRecipient.textContent = recipient;
    els.revealMessage.textContent = wishData.m;
    els.revealSender.textContent = sender;

    if (wishData.p) {
      els.revealPs.textContent = `P.S. ${wishData.p}`;
      els.revealPs.classList.remove('is-hidden');
    } else {
      els.revealPs.classList.add('is-hidden');
    }

    applyCardClasses(els.revealCard, wishData.t, wishData.f);
    state.activeEffectOverride = wishData.fx;
    els.backToStudioBtn.classList.toggle('is-hidden', !isPreview);

    els.revealView._activeWish = wishData;
  }

  function showStudioView() {
    state.activeEffectOverride = null;
    els.revealView.classList.add('is-hidden');
    els.studioView.classList.remove('is-hidden');
    els.envelopeStage.classList.remove('is-hidden');
    els.openedStage.classList.add('is-hidden');
    syncPreviewAndLinks();
  }

  function showRevealView(wishData, isPreview = false) {
    populateRevealCard(wishData, isPreview);
    els.studioView.classList.add('is-hidden');
    els.revealView.classList.remove('is-hidden');
    els.envelopeStage.classList.remove('is-hidden');
    els.openedStage.classList.add('is-hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ============================================================
     High-Resolution PNG Exporter (Portrait Card & Wide Story)
     ============================================================ */
  function wrapCanvasText(context, text, maxWidth) {
    const paragraphs = text.split('\n');
    const lines = [];
    paragraphs.forEach((para) => {
      const words = para.trim().split(/\s+/).filter(Boolean);
      if (words.length === 0) {
        lines.push('');
        return;
      }
      let current = words[0];
      for (let i = 1; i < words.length; i += 1) {
        const test = `${current} ${words[i]}`;
        if (context.measureText(test).width <= maxWidth) {
          current = test;
        } else {
          lines.push(current);
          current = words[i];
        }
      }
      lines.push(current);
    });
    return lines;
  }

  function downloadCardImage(rawData, format = 'portrait') {
    const cardData = sanitizePayload(rawData);
    const recipient = cardData.r || 'Friend';
    const sender = cardData.s || 'Someone Special';
    const isWide = format === 'wide';

    const w = isWide ? 1600 : 1200;
    const h = isWide ? 900 : 1480;
    const outCanvas = document.createElement('canvas');
    outCanvas.width = w;
    outCanvas.height = h;
    const c = outCanvas.getContext('2d');

    const palette = THEME_PALETTES[cardData.t] || THEME_PALETTES['midnight-gold'];

    const bgGrad = c.createLinearGradient(0, 0, w, h);
    bgGrad.addColorStop(0, palette.bgTop);
    bgGrad.addColorStop(0.55, palette.bgMid);
    bgGrad.addColorStop(1, palette.bgBot);
    c.fillStyle = bgGrad;
    c.fillRect(0, 0, w, h);

    const rad = c.createRadialGradient(w / 2, h * 0.16, 20, w / 2, h * 0.2, w * 0.55);
    rad.addColorStop(0, palette.glow);
    rad.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = rad;
    c.fillRect(0, 0, w, h);

    // Deterministic decorative stars
    for (let i = 0; i < 120; i += 1) {
      const x = ((i * 197) % (w - 80)) + 40;
      const y = ((i * 313) % (h - 80)) + 40;
      const r = (i % 3) + 1;
      c.fillStyle = i % 4 === 0 ? 'rgba(246, 216, 137, 0.55)' : 'rgba(255, 255, 255, 0.24)';
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fill();
    }

    // Ornate Double Frame
    c.strokeStyle = 'rgba(246, 216, 137, 0.6)';
    c.lineWidth = 3;
    c.strokeRect(42, 42, w - 84, h - 84);
    c.strokeStyle = 'rgba(246, 216, 137, 0.28)';
    c.lineWidth = 1.5;
    c.strokeRect(60, 60, w - 120, h - 120);

    // Corner Flourishes
    const cornerLen = 36;
    c.strokeStyle = palette.accent;
    c.lineWidth = 4;
    [
      [74, 74, 1, 1],
      [w - 74, 74, -1, 1],
      [74, h - 74, 1, -1],
      [w - 74, h - 74, -1, -1],
    ].forEach(([cx, cy, dx, dy]) => {
      c.beginPath();
      c.moveTo(cx, cy + dy * cornerLen);
      c.lineTo(cx, cy);
      c.lineTo(cx + dx * cornerLen, cy);
      c.stroke();
    });

    const centerX = w / 2;
    const emblemY = isWide ? 145 : 210;

    c.save();
    c.beginPath();
    c.arc(centerX, emblemY, isWide ? 44 : 58, 0, Math.PI * 2);
    c.fillStyle = 'rgba(246, 216, 137, 0.14)';
    c.fill();
    c.lineWidth = 2;
    c.strokeStyle = 'rgba(246, 216, 137, 0.65)';
    c.stroke();

    c.fillStyle = palette.accent;
    c.font = `${isWide ? 42 : 54}px "Segoe UI Emoji", "Apple Color Emoji", Georgia, serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(cardData.e, centerX, emblemY + 2);
    c.restore();

    c.fillStyle = palette.accent;
    c.font = `600 ${isWide ? 22 : 27}px Cinzel, Georgia, serif`;
    c.textAlign = 'center';
    c.fillText(OCCASION_LABELS[cardData.o].toUpperCase(), centerX, isWide ? 235 : 330);

    c.fillStyle = '#fff5d6';
    c.font = `600 ${isWide ? 48 : 62}px "Cormorant Garamond", Georgia, serif`;
    c.fillText(`Dear ${recipient},`, centerX, isWide ? 305 : 420);

    const bodyFont = cardData.f === 'modern'
      ? `500 ${isWide ? 30 : 35}px "Plus Jakarta Sans", sans-serif`
      : cardData.f === 'royal'
        ? `600 ${isWide ? 29 : 34}px Cinzel, Georgia, serif`
        : `500 ${isWide ? 34 : 42}px "Cormorant Garamond", Georgia, serif`;

    c.fillStyle = palette.text;
    c.font = bodyFont;
    const lines = wrapCanvasText(c, cardData.m, w - (isWide ? 320 : 250)).slice(0, isWide ? 6 : 10);
    const lineHeight = isWide ? 46 : 58;
    const blockStart = isWide ? 375 : 515;
    lines.forEach((line, idx) => {
      c.fillText(line, centerX, blockStart + idx * lineHeight);
    });

    if (cardData.p) {
      c.fillStyle = palette.accent;
      c.font = `italic ${isWide ? 24 : 28}px "Plus Jakarta Sans", sans-serif`;
      c.fillText(`P.S. ${cardData.p}`, centerX, blockStart + lines.length * lineHeight + 28);
    }

    const dividerY = isWide ? h - 205 : Math.max(1010, blockStart + lines.length * lineHeight + 70);
    const lineGrad = c.createLinearGradient(centerX - 220, 0, centerX + 220, 0);
    lineGrad.addColorStop(0, 'rgba(246,216,137,0)');
    lineGrad.addColorStop(0.5, 'rgba(246,216,137,0.75)');
    lineGrad.addColorStop(1, 'rgba(246,216,137,0)');
    c.strokeStyle = lineGrad;
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(centerX - 220, dividerY);
    c.lineTo(centerX + 220, dividerY);
    c.stroke();

    c.fillStyle = '#c5cde4';
    c.font = `500 ${isWide ? 24 : 28}px "Plus Jakarta Sans", sans-serif`;
    c.fillText('Warmest wishes,', centerX, dividerY + (isWide ? 42 : 58));

    c.fillStyle = palette.accent;
    c.font = `italic ${isWide ? 54 : 66}px "Great Vibes", "Cormorant Garamond", Georgia, serif`;
    c.fillText(sender, centerX, dividerY + (isWide ? 105 : 132));

    c.fillStyle = 'rgba(246, 216, 137, 0.78)';
    c.font = `600 ${isWide ? 19 : 22}px Cinzel, Georgia, serif`;
    c.fillText('MERRYME  •  2026 – 2027', centerX, h - (isWide ? 58 : 95));

    const slug = recipient.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'wish';
    const link = document.createElement('a');
    link.download = `merryme-${slug}-${format}.png`;
    link.href = outCanvas.toDataURL('image/png');
    link.click();
    showToast(`🖼️ Downloaded ${isWide ? 'Widescreen' : 'Card'} PNG!`);
  }

  /* ============================================================
     Midnight Sky Engine (Stars, Snow, Confetti & Fireworks)
     ============================================================ */
  const canvas = document.getElementById('sky-canvas');
  const ctx = canvas.getContext('2d');
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let width = 0;
  let height = 0;
  const stars = [];
  const snowflakes = [];
  const confettiBits = [];
  const rockets = [];
  const particles = [];

  const FIREWORK_COLORS = ['#ffe082', '#ff6b8b', '#7dd3fc', '#a7f3d0', '#f9a8d4', '#ffffff'];

  function activeEffect() {
    return state.activeEffectOverride || state.effect;
  }

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function initSky() {
    stars.length = 0;
    snowflakes.length = 0;
    confettiBits.length = 0;

    const starCount = Math.min(130, Math.floor((width * height) / 11000));
    for (let i = 0; i < starCount; i += 1) {
      stars.push({
        x: Math.random() * width,
        y: Math.random() * height * 0.85,
        r: Math.random() * 1.5 + 0.4,
        phase: Math.random() * Math.PI * 2,
        speed: Math.random() * 0.02 + 0.008,
      });
    }

    const snowCount = prefersReducedMotion ? 20 : Math.min(72, Math.floor(width / 18));
    for (let i = 0; i < snowCount; i += 1) {
      snowflakes.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 2.2 + 0.9,
        vy: Math.random() * 0.65 + 0.28,
        vx: (Math.random() - 0.5) * 0.35,
        alpha: Math.random() * 0.45 + 0.2,
      });
    }

    const confettiCount = prefersReducedMotion ? 16 : Math.min(60, Math.floor(width / 22));
    for (let i = 0; i < confettiCount; i += 1) {
      confettiBits.push({
        x: Math.random() * width,
        y: Math.random() * height,
        w: Math.random() * 6 + 4,
        h: Math.random() * 4 + 3,
        vy: Math.random() * 0.9 + 0.45,
        vx: (Math.random() - 0.5) * 0.6,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.06,
        color: FIREWORK_COLORS[i % FIREWORK_COLORS.length],
      });
    }
  }

  function explodeFirework(x, y) {
    const colorA = FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)];
    const colorB = FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)];
    const count = 44;
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.14;
      const speed = Math.random() * 4.2 + 1.6;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        alpha: 1,
        decay: Math.random() * 0.015 + 0.012,
        color: i % 2 === 0 ? colorA : colorB,
        size: Math.random() * 2.2 + 1.2,
      });
    }
    playFireworkPop();
  }

  function launchFirework(targetX, targetY) {
    const startX = targetX !== undefined ? targetX + (Math.random() - 0.5) * 80 : Math.random() * width * 0.7 + width * 0.15;
    const goalX = targetX !== undefined ? targetX : startX + (Math.random() - 0.5) * 90;
    const goalY = targetY !== undefined ? targetY : Math.random() * height * 0.42 + height * 0.12;
    rockets.push({
      x: startX,
      y: height + 10,
      vx: (goalX - startX) * 0.032,
      vy: -Math.sqrt(Math.max(60, height - goalY)) * 0.42,
      goalY,
      color: '#ffe082',
    });
  }

  function celebrateBurst() {
    launchFirework(width * 0.25, height * 0.25);
    setTimeout(() => launchFirework(width * 0.75, height * 0.22), 180);
    setTimeout(() => launchFirework(width * 0.5, height * 0.18), 360);
    setTimeout(() => launchFirework(width * 0.38, height * 0.32), 540);
  }

  function animateSky() {
    if (document.visibilityState === 'visible') {
      ctx.clearRect(0, 0, width, height);
      const mode = activeEffect();

      // Twinkling stars
      for (let i = 0; i < stars.length; i += 1) {
        const s = stars[i];
        s.phase += s.speed;
        const alpha = 0.24 + 0.54 * (0.5 + 0.5 * Math.sin(s.phase));
        ctx.fillStyle = `rgba(255, 245, 214, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Snowfall (for snow & snow-fireworks)
      if (!prefersReducedMotion && (mode === 'snow' || mode === 'snow-fireworks')) {
        for (let i = 0; i < snowflakes.length; i += 1) {
          const f = snowflakes[i];
          f.y += f.vy;
          f.x += f.vx + Math.sin(f.y * 0.015) * 0.2;
          if (f.y > height + 8) {
            f.y = -8;
            f.x = Math.random() * width;
          }
          if (f.x > width + 8) f.x = -8;
          if (f.x < -8) f.x = width + 8;
          ctx.fillStyle = `rgba(255, 255, 255, ${f.alpha})`;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Golden Confetti (for confetti mode)
      if (!prefersReducedMotion && mode === 'confetti') {
        for (let i = 0; i < confettiBits.length; i += 1) {
          const c = confettiBits[i];
          c.y += c.vy;
          c.x += c.vx + Math.sin(c.y * 0.02) * 0.25;
          c.rot += c.vrot;
          if (c.y > height + 10) {
            c.y = -10;
            c.x = Math.random() * width;
          }
          ctx.save();
          ctx.translate(c.x, c.y);
          ctx.rotate(c.rot);
          ctx.globalAlpha = 0.72;
          ctx.fillStyle = c.color;
          ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
          ctx.restore();
        }
      }

      // Ascending firework rockets
      for (let i = rockets.length - 1; i >= 0; i -= 1) {
        const r = rockets[i];
        r.x += r.vx;
        r.y += r.vy;
        r.vy += 0.06;

        ctx.fillStyle = r.color;
        ctx.beginPath();
        ctx.arc(r.x, r.y, 2.2, 0, Math.PI * 2);
        ctx.fill();

        if (r.vy >= -0.8 || r.y <= r.goalY) {
          explodeFirework(r.x, r.y);
          rockets.splice(i, 1);
        }
      }

      // Firework burst particles
      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.045;
        p.vx *= 0.985;
        p.vy *= 0.985;
        p.alpha -= p.decay;

        if (p.alpha <= 0) {
          particles.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    requestAnimationFrame(animateSky);
  }

  /* ============================================================
     Holiday Countdowns (Christmas 2026 & New Year 2027)
     ============================================================ */
  function formatCountdown(targetDate, doneText) {
    const diff = targetDate.getTime() - Date.now();
    if (diff <= 0) return doneText;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const mins = Math.floor((diff / (1000 * 60)) % 60);
    const secs = Math.floor((diff / 1000) % 60);
    return `${days}d ${String(hours).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
  }

  function updateCountdowns() {
    const xmas = new Date(2026, 11, 25, 0, 0, 0);
    const ny = new Date(2027, 0, 1, 0, 0, 0);
    els.countdownXmas.textContent = formatCountdown(xmas, 'Merry Christmas! 🎄');
    els.countdownNy.textContent = formatCountdown(ny, 'Happy New Year 2027! 🥂');
  }

  /* ============================================================
     Modals & Events
     ============================================================ */
  function openModal(modalEl) {
    modalEl.classList.remove('is-hidden');
  }

  function closeModal(modalEl) {
    modalEl.classList.add('is-hidden');
  }

  function bindEvents() {
    document.querySelectorAll('[data-occasion]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-occasion]').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        state.occasion = btn.dataset.occasion;
        syncPreviewAndLinks();
      });
    });

    document.querySelectorAll('[data-theme]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-theme]').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        state.theme = btn.dataset.theme;
        syncPreviewAndLinks();
      });
    });

    document.querySelectorAll('[data-emblem]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-emblem]').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        state.emblem = btn.dataset.emblem;
        syncPreviewAndLinks();
      });
    });

    els.effectSelect.addEventListener('change', (e) => {
      state.effect = ALLOWED_EFFECTS.has(e.target.value) ? e.target.value : 'snow-fireworks';
      if (state.effect === 'fireworks' || state.effect === 'snow-fireworks') {
        launchFirework();
      }
      syncPreviewAndLinks();
    });

    els.fontSelect.addEventListener('change', (e) => {
      state.font = ALLOWED_FONTS.has(e.target.value) ? e.target.value : 'classic';
      syncPreviewAndLinks();
    });

    els.recipientInput.addEventListener('input', (e) => {
      state.recipient = e.target.value;
      syncPreviewAndLinks();
    });

    els.senderInput.addEventListener('input', (e) => {
      state.sender = e.target.value;
      syncPreviewAndLinks();
    });

    els.messageInput.addEventListener('input', (e) => {
      state.message = e.target.value;
      syncPreviewAndLinks();
    });

    els.psInput.addEventListener('input', (e) => {
      state.ps = e.target.value;
      syncPreviewAndLinks();
    });

    document.querySelectorAll('[data-category]').forEach((pill) => {
      pill.addEventListener('click', () => {
        document.querySelectorAll('[data-category]').forEach((p) => p.classList.remove('is-active'));
        pill.classList.add('is-active');
        state.category = pill.dataset.category;
        const pool = WISH_TEMPLATES[state.category]?.[state.occasion] || WISH_TEMPLATES[state.category].both;
        state.templateIndex = 0;
        state.message = pool[0];
        els.messageInput.value = state.message;
        syncPreviewAndLinks();
      });
    });

    els.inspireBtn.addEventListener('click', () => {
      const pool = WISH_TEMPLATES[state.category]?.[state.occasion] || WISH_TEMPLATES[state.category].both;
      state.templateIndex = (state.templateIndex + 1) % pool.length;
      state.message = pool[state.templateIndex];
      els.messageInput.value = state.message;
      syncPreviewAndLinks();
      showToast('✨ Fresh holiday wish loaded!');
    });

    els.copyLinkBtn.addEventListener('click', () => copyText(els.shareUrlInput.value));
    els.copyUrlInline.addEventListener('click', () => copyText(els.shareUrlInput.value));

    if (navigator.share) {
      els.nativeShareBtn.classList.remove('is-hidden');
      els.nativeShareBtn.addEventListener('click', async () => {
        try {
          await navigator.share({
            title: `MERRYME — ${OCCASION_LABELS[state.occasion]}`,
            text: `✨ Open your personalized holiday wish from ${state.sender.trim() || 'a friend'}!`,
            url: els.shareUrlInput.value,
          });
        } catch {
          // Dismissed by user
        }
      });
    }

    els.saveLocalBtn.addEventListener('click', () => saveWishToVault(currentPayload()));
    els.downloadPortraitBtn.addEventListener('click', () => downloadCardImage(currentPayload(), 'portrait'));
    els.downloadWideBtn.addEventListener('click', () => downloadCardImage(currentPayload(), 'wide'));

    els.previewRevealBtn.addEventListener('click', () => {
      showRevealView(currentPayload(), true);
    });

    els.openEnvelopeBtn.addEventListener('click', () => {
      els.envelopeStage.classList.add('is-hidden');
      els.openedStage.classList.remove('is-hidden');
      celebrateBurst();
      playHolidayChime();
    });

    els.replyWishBtn.addEventListener('click', () => {
      const active = els.revealView._activeWish;
      if (active) {
        if (active.s && active.s !== 'Someone Special') {
          state.recipient = active.s;
          els.recipientInput.value = active.s;
        }
        if (active.r && active.r !== 'Friend') {
          state.sender = active.r;
          els.senderInput.value = active.r;
        }
      }
      if (window.location.search) {
        window.history.replaceState({}, '', window.location.href.split('?')[0]);
      }
      showStudioView();
      showToast('✨ Craft your reply wish!');
    });

    els.revealDownloadBtn.addEventListener('click', () => {
      if (els.revealView._activeWish) {
        downloadCardImage(els.revealView._activeWish, 'portrait');
      }
    });

    els.revealSaveBtn.addEventListener('click', () => {
      if (els.revealView._activeWish) {
        saveWishToVault(els.revealView._activeWish);
      }
    });

    els.backToStudioBtn.addEventListener('click', showStudioView);

    els.brandHome.addEventListener('click', (e) => {
      e.preventDefault();
      if (window.location.search) {
        window.history.replaceState({}, '', window.location.href.split('?')[0]);
      }
      showStudioView();
    });

    els.launchFireworkBtn.addEventListener('click', celebrateBurst);
    canvas.addEventListener('click', (e) => {
      launchFirework(e.clientX, Math.min(e.clientY, height * 0.65));
    });

    els.soundToggleBtn.addEventListener('click', () => {
      state.soundEnabled = !state.soundEnabled;
      els.soundToggleBtn.setAttribute('aria-pressed', String(state.soundEnabled));
      els.soundIcon.textContent = state.soundEnabled ? '🔊' : '🔇';
      els.soundLabel.textContent = state.soundEnabled ? 'Sound On' : 'Sound Off';
      if (state.soundEnabled) playHolidayChime();
    });

    // Modals
    els.savedDrawerBtn.addEventListener('click', () => {
      renderSavedModal();
      openModal(els.savedModal);
    });
    els.closeSavedBtn.addEventListener('click', () => closeModal(els.savedModal));
    els.savedModal.addEventListener('click', (e) => {
      if (e.target === els.savedModal) closeModal(els.savedModal);
    });

    els.openDeployBtn.addEventListener('click', () => openModal(els.deployModal));
    els.closeDeployBtn.addEventListener('click', () => closeModal(els.deployModal));
    els.deployModal.addEventListener('click', (e) => {
      if (e.target === els.deployModal) closeModal(els.deployModal);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeModal(els.savedModal);
        closeModal(els.deployModal);
      }
    });
  }

  /* ============================================================
     Bootstrap
     ============================================================ */
  function init() {
    resizeCanvas();
    initSky();
    animateSky();
    window.addEventListener('resize', () => {
      resizeCanvas();
      initSky();
    });

    if (!prefersReducedMotion) {
      setTimeout(() => {
        const mode = activeEffect();
        if (mode === 'fireworks' || mode === 'snow-fireworks') launchFirework();
      }, 900);
      setInterval(() => {
        const mode = activeEffect();
        if (document.visibilityState === 'visible' && (mode === 'fireworks' || mode === 'snow-fireworks')) {
          launchFirework();
        }
      }, modeIntervalMs());
    }

    function modeIntervalMs() {
      return activeEffect() === 'fireworks' ? 2400 : 4200;
    }

    updateCountdowns();
    setInterval(updateCountdowns, 1000);
    updateSavedBadge();

    // Show local hosting hint when running on file:// or localhost
    const host = window.location.hostname;
    if (window.location.protocol === 'file:' || host === 'localhost' || host === '127.0.0.1') {
      els.localOriginNotice.classList.remove('is-hidden');
    }

    els.messageInput.value = state.message;
    bindEvents();

    const params = new URLSearchParams(window.location.search);
    const wishToken = params.get('w');
    if (wishToken) {
      const decoded = decodeWish(wishToken);
      if (decoded) {
        showRevealView(decoded, false);
        return;
      }
      showToast('That wish link was invalid or incomplete — create a new one!');
    }

    showStudioView();
  }

  init();
})();
