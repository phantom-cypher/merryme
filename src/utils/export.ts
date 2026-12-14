import type { EmblemId, GreetingCardData } from '../types/greeting';
import { createParticleSystem, stepAndDrawParticles } from './particles';
import { sanitizeGreetingData } from './sanitize';
import { resolveCardStyle, type ResolvedStyle } from './themeResolver';

export function buildSafeFilename(card: GreetingCardData, ext: string): string {
  const base = (card.recipientName || card.title || 'greeting')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36);
  return `merryme-${base || 'card'}.${ext}`;
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not load image for export.'));
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      lines.push('');
      continue;
    }
    const words = trimmed.split(/\s+/);
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

function drawCanvasEmblem(
  ctx: CanvasRenderingContext2D,
  emblem: EmblemId,
  cx: number,
  cy: number,
  color: string
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Soft badge circle behind emblem
  ctx.save();
  ctx.globalAlpha = 0.14;
  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = 0.4;
  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  if (emblem === 'heart') {
    ctx.beginPath();
    ctx.moveTo(0, 22);
    ctx.bezierCurveTo(-30, 2, -26, -24, -10, -24);
    ctx.bezierCurveTo(-3, -24, 0, -16, 0, -14);
    ctx.bezierCurveTo(0, -16, 3, -24, 10, -24);
    ctx.bezierCurveTo(26, -24, 30, 2, 0, 22);
    ctx.stroke();
  } else if (emblem === 'snowflake') {
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 3);
      ctx.beginPath();
      ctx.moveTo(0, -26);
      ctx.lineTo(0, 26);
      ctx.moveTo(-8, -18);
      ctx.lineTo(0, -11);
      ctx.lineTo(8, -18);
      ctx.moveTo(-8, 18);
      ctx.lineTo(0, 11);
      ctx.lineTo(8, 18);
      ctx.stroke();
      ctx.restore();
    }
  } else if (emblem === 'wreath') {
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(0, 2, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(0, 2, 19, 0, Math.PI * 2);
    ctx.stroke();
    // Center star
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = (i * 4 * Math.PI) / 5 - Math.PI / 2;
      const r = 10;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r + 2);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r + 2);
    }
    ctx.closePath();
    ctx.fill();
  } else {
    // Crisp 4-point celebratory starburst
    ctx.beginPath();
    ctx.moveTo(0, -28);
    ctx.quadraticCurveTo(0, 0, 28, 0);
    ctx.quadraticCurveTo(0, 0, 0, 28);
    ctx.quadraticCurveTo(0, 0, -28, 0);
    ctx.quadraticCurveTo(0, 0, 0, -28);
    ctx.stroke();
    ctx.save();
    ctx.globalAlpha = 0.25;
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

async function renderCardFrameToCanvas(
  ctx: CanvasRenderingContext2D,
  card: GreetingCardData,
  style: ResolvedStyle,
  width: number,
  height: number,
  loadedPhoto: HTMLImageElement | null
): Promise<void> {
  // Backdrop
  ctx.fillStyle = style.theme.backdropColor;
  ctx.fillRect(0, 0, width, height);

  const padX = Math.round(width * 0.08);
  const padY = Math.round(height * 0.06);
  const cardW = width - padX * 2;
  const cardH = height - padY * 2;

  // Drop shadow + card surface
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.42)';
  ctx.shadowBlur = 42;
  ctx.shadowOffsetY = 18;
  drawRoundedRect(ctx, padX, padY, cardW, cardH, 36);
  ctx.fillStyle = style.cardBg;
  ctx.fill();
  ctx.restore();

  // Outer foil border
  if (card.foil !== 'none') {
    ctx.save();
    drawRoundedRect(ctx, padX, padY, cardW, cardH, 36);
    ctx.strokeStyle = style.foilColor;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Inner foil border
    drawRoundedRect(ctx, padX + 22, padY + 22, cardW - 44, cardH - 44, 24);
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  const centerX = width / 2;
  const isLeft = card.alignment === 'left';
  const textX = isLeft ? padX + 76 : centerX;
  const maxTextW = cardW - 152;
  ctx.textAlign = isLeft ? 'left' : 'center';

  const headingFontFamily =
    card.fontPair === 'handwritten'
      ? '"Caveat", cursive'
      : card.fontPair === 'modern'
        ? '"Plus Jakarta Sans", sans-serif'
        : card.fontPair === 'festive'
          ? '"Playfair Display", Georgia, serif'
          : '"Cormorant Garamond", Georgia, serif';

  const bodyFontFamily = '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif';

  let cursorY = padY + 86;

  // Badge pill
  if (card.badgeText) {
    ctx.save();
    ctx.font = `600 20px ${bodyFontFamily}`;
    const label = card.badgeText.toUpperCase();
    const badgeW = Math.min(maxTextW, ctx.measureText(label).width + 44);
    const badgeX = isLeft ? textX : centerX - badgeW / 2;
    drawRoundedRect(ctx, badgeX, cursorY - 24, badgeW, 38, 19);
    ctx.fillStyle = `${style.accent}22`;
    ctx.fill();
    ctx.strokeStyle = `${style.accent}88`;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = style.accent;
    ctx.textAlign = 'center';
    ctx.fillText(label, badgeX + badgeW / 2, cursorY + 2);
    ctx.restore();
    cursorY += 54;
  }

  // Photo or emblem
  if (loadedPhoto) {
    const maxImgW = 340;
    const maxImgH = 260;
    const ratio = Math.min(maxImgW / loadedPhoto.width, maxImgH / loadedPhoto.height);
    const drawW = Math.round(loadedPhoto.width * ratio);
    const drawH = Math.round(loadedPhoto.height * ratio);
    const imgX = isLeft ? textX : centerX - drawW / 2;
    ctx.save();
    drawRoundedRect(ctx, imgX - 8, cursorY - 8, drawW + 16, drawH + 16, 22);
    ctx.fillStyle = style.cardSurface;
    ctx.fill();
    ctx.strokeStyle = `${style.accent}66`;
    ctx.lineWidth = 2;
    ctx.stroke();
    drawRoundedRect(ctx, imgX, cursorY, drawW, drawH, 16);
    ctx.clip();
    ctx.drawImage(loadedPhoto, imgX, cursorY, drawW, drawH);
    ctx.restore();
    cursorY += drawH + 54;
  } else {
    const emblemX = isLeft ? textX + 56 : centerX;
    drawCanvasEmblem(ctx, card.emblem, emblemX, cursorY + 48, style.accent);
    cursorY += 146;
  }

  // Recipient
  if (card.recipientName) {
    ctx.fillStyle = style.accent;
    ctx.font = `600 22px ${bodyFontFamily}`;
    ctx.fillText(`FOR ${card.recipientName.toUpperCase()}`, textX, cursorY);
    cursorY += 46;
  }

  // Title
  ctx.fillStyle = style.textPrimary;
  ctx.font = `600 54px ${headingFontFamily}`;
  const titleLines = wrapText(ctx, card.title || 'Warmest Wishes', maxTextW).slice(0, 3);
  for (const line of titleLines) {
    ctx.fillText(line, textX, cursorY);
    cursorY += 62;
  }

  // Divider
  cursorY += 10;
  ctx.fillStyle = `${style.accent}88`;
  const divX = isLeft ? textX : centerX - 60;
  ctx.fillRect(divX, cursorY, 120, 2);
  cursorY += 48;

  // Body message
  ctx.fillStyle = style.textMuted;
  ctx.font = `400 28px ${bodyFontFamily}`;
  const messageLines = wrapText(ctx, card.message, maxTextW).slice(0, 11);
  for (const line of messageLines) {
    if (line === '') {
      cursorY += 20;
    } else {
      ctx.fillText(line, textX, cursorY);
      cursorY += 42;
    }
  }

  // Footer area pinned nicely near bottom of card
  const footerY = padY + cardH - 155;
  ctx.fillStyle = `${style.accent}44`;
  ctx.fillRect(padX + 76, footerY - 36, cardW - 152, 1.5);

  if (card.senderName) {
    ctx.fillStyle = style.textPrimary;
    ctx.font = `600 34px ${headingFontFamily}`;
    ctx.fillText(card.senderName, textX, footerY + 12);
  }

  if (card.postscript) {
    ctx.fillStyle = style.textMuted;
    ctx.font = `italic 22px ${bodyFontFamily}`;
    ctx.fillText(card.postscript, textX, footerY + 52);
  }

  // Wax seal
  if (card.sealInitials) {
    const sealX = isLeft ? padX + cardW - 108 : centerX;
    const sealY = padY + cardH - 62;
    ctx.save();
    ctx.beginPath();
    ctx.arc(sealX, sealY, 32, 0, Math.PI * 2);
    ctx.fillStyle = card.sealColor;
    ctx.fill();
    if (card.foil !== 'none') {
      ctx.strokeStyle = style.foilColor;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 22px ${bodyFontFamily}`;
    ctx.fillText(card.sealInitials, sealX, sealY + 1);
    ctx.restore();
  }
}

export async function exportCardAsPng(card: GreetingCardData): Promise<void> {
  const sanitized = sanitizeGreetingData(card);
  const style = resolveCardStyle(sanitized);
  const width = 1200;
  const height = 1600;

  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D export is unavailable in this browser.');

  const loadedPhoto = sanitized.photoDataUrl ? await loadImage(sanitized.photoDataUrl) : null;
  await renderCardFrameToCanvas(ctx, sanitized, style, width, height, loadedPhoto);

  // Add subtle ambient particles to static PNG too
  const particles = createParticleSystem(
    width,
    height,
    sanitized.particleEffect,
    sanitized.intensity,
    style.theme.particleColors
  );
  stepAndDrawParticles(ctx, particles, width, height, 1.2);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/png', 1.0)
  );
  if (!blob) throw new Error('Failed to encode PNG image.');
  triggerDownload(blob, buildSafeFilename(sanitized, 'png'));
}

export async function exportAnimatedVideo(
  card: GreetingCardData,
  onProgress?: (pct: number) => void
): Promise<{ extension: string }> {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Animated video recording is not supported in this browser. Try PNG or Interactive HTML export.');
  }

  const sanitized = sanitizeGreetingData(card);
  const style = resolveCardStyle(sanitized);
  const width = 900;
  const height = 1200;

  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }

  // Pre-render the static card layer onto an offscreen canvas for smooth 30fps compositing
  const baseCanvas = document.createElement('canvas');
  baseCanvas.width = width;
  baseCanvas.height = height;
  const baseCtx = baseCanvas.getContext('2d');
  if (!baseCtx) throw new Error('Canvas 2D unavailable.');

  const loadedPhoto = sanitized.photoDataUrl ? await loadImage(sanitized.photoDataUrl) : null;
  await renderCardFrameToCanvas(baseCtx, sanitized, style, width, height, loadedPhoto);

  const recordCanvas = document.createElement('canvas');
  recordCanvas.width = width;
  recordCanvas.height = height;
  const ctx = recordCanvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable.');

  const mimeCandidates = [
    { mime: 'video/webm;codecs=vp9', ext: 'webm' },
    { mime: 'video/webm;codecs=vp8', ext: 'webm' },
    { mime: 'video/webm', ext: 'webm' },
    { mime: 'video/mp4', ext: 'mp4' },
  ];
  const supported =
    mimeCandidates.find((c) => MediaRecorder.isTypeSupported(c.mime)) ?? {
      mime: '',
      ext: 'webm',
    };

  const stream = recordCanvas.captureStream(30);
  const recorder = supported.mime
    ? new MediaRecorder(stream, { mimeType: supported.mime, videoBitsPerSecond: 3_500_000 })
    : new MediaRecorder(stream);

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data.size > 0) chunks.push(ev.data);
  };

  const particles = createParticleSystem(
    width,
    height,
    sanitized.particleEffect,
    sanitized.intensity,
    style.theme.particleColors
  );

  const durationMs = 4200;
  const start = performance.now();

  const finished = new Promise<void>((resolve, reject) => {
    recorder.onstop = () => resolve();
    recorder.onerror = () => reject(new Error('Video recording failed.'));
  });

  recorder.start(200);

  await new Promise<void>((resolveFrames) => {
    const tick = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / durationMs);
      onProgress?.(Math.round(progress * 100));

      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(baseCanvas, 0, 0);
      stepAndDrawParticles(ctx, particles, width, height, elapsed / 1000);

      if (elapsed < durationMs) {
        window.requestAnimationFrame(tick);
      } else {
        resolveFrames();
      }
    };
    window.requestAnimationFrame(tick);
  });

  recorder.stop();
  await finished;

  const blob = new Blob(chunks, { type: supported.mime || 'video/webm' });
  triggerDownload(blob, buildSafeFilename(sanitized, supported.ext));
  return { extension: supported.ext };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function exportStandaloneHtml(card: GreetingCardData): void {
  const sanitized = sanitizeGreetingData(card);
  const style = resolveCardStyle(sanitized);

  const safeJsonForScript = JSON.stringify({
    effect: sanitized.particleEffect,
    intensity: sanitized.intensity,
    colors: style.theme.particleColors,
  }).replace(/</g, '\\u003c');

  const photoHtml = sanitized.photoDataUrl
    ? `<div style="margin:18px auto;display:inline-block;padding:6px;border-radius:16px;background:${style.cardSurface};border:1px solid ${style.accent}55;"><img src="${sanitized.photoDataUrl}" alt="Greeting photo" style="max-height:210px;border-radius:12px;display:block;"/></div>`
    : '';

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${escapeHtml(sanitized.title || 'MERRYME Greeting')}</title>
<style>
  *{box-sizing:border-box}
  body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;background:${style.bgGradient};font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;color:${style.textPrimary};overflow-x:hidden}
  #fx{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:1}
  .wrap{position:relative;z-index:2;width:100%;max-width:520px;text-align:${sanitized.alignment}}
  .env{background:${sanitized.envelopeColor};border:1.5px solid ${style.foilColor === 'transparent' ? 'rgba(255,255,255,0.25)' : style.foilColor};border-radius:20px;padding:48px 28px;text-align:center;box-shadow:0 24px 60px rgba(0,0,0,.45);cursor:pointer}
  .seal{width:56px;height:56px;border-radius:999px;margin:20px auto;background:${sanitized.sealColor};border:2px solid ${style.foilColor === 'transparent' ? '#fff' : style.foilColor};color:#fff;font-weight:700;display:flex;align-items:center;justify-content:center}
  .btn{background:#fff;color:#111;border:none;border-radius:999px;padding:12px 24px;font-weight:600;cursor:pointer;font-size:14px}
  .card{display:none;background:${style.cardBg};border:1.5px solid ${style.foilColor === 'transparent' ? 'rgba(255,255,255,0.18)' : style.foilColor};border-radius:24px;padding:42px 32px;box-shadow:0 28px 70px rgba(0,0,0,.45);animation:pop .6s cubic-bezier(.22,1,.36,1) both}
  .badge{display:inline-block;padding:5px 14px;border-radius:999px;font-size:11px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:${style.accent};border:1px solid ${style.accent}66;background:${style.accent}18}
  h1{font-family:Georgia,serif;font-size:30px;line-height:1.2;margin:14px 0}
  .msg{color:${style.textMuted};line-height:1.7;white-space:pre-line;font-size:15.5px}
  .sig{margin-top:26px;padding-top:18px;border-top:1px solid ${style.accent}33;font-family:Georgia,serif;font-size:20px}
  @keyframes pop{from{opacity:0;transform:translateY(22px) scale(.96)}to{opacity:1;transform:none}}
</style>
</head>
<body>
<canvas id="fx"></canvas>
<div class="wrap">
  <div id="env" class="env" onclick="openCard()">
    <div style="font-size:11px;letter-spacing:.2em;text-transform:uppercase;opacity:.75">${escapeHtml(sanitized.badgeText)}</div>
    <div style="font-family:Georgia,serif;font-size:28px;margin-top:8px;color:#fff">${escapeHtml(sanitized.recipientName || 'For You')}</div>
    <div class="seal">${escapeHtml(sanitized.sealInitials || 'M')}</div>
    <button class="btn" type="button">Open Greeting</button>
  </div>
  <article id="card" class="card">
    ${sanitized.badgeText ? `<div class="badge">${escapeHtml(sanitized.badgeText)}</div>` : ''}
    ${photoHtml}
    ${sanitized.recipientName ? `<p style="font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:${style.accent};margin:16px 0 4px">For ${escapeHtml(sanitized.recipientName)}</p>` : ''}
    <h1>${escapeHtml(sanitized.title)}</h1>
    <p class="msg">${escapeHtml(sanitized.message)}</p>
    <div class="sig">
      <div>${escapeHtml(sanitized.senderName)}</div>
      ${sanitized.postscript ? `<div style="font-size:12px;font-style:italic;color:${style.textMuted};margin-top:6px;font-family:sans-serif">${escapeHtml(sanitized.postscript)}</div>` : ''}
    </div>
  </article>
</div>
<script>
function openCard(){document.getElementById('env').style.display='none';document.getElementById('card').style.display='block';}
(function(){
  var cfg=${safeJsonForScript};
  if(cfg.effect==='none')return;
  var c=document.getElementById('fx'),ctx=c.getContext('2d'),w=0,h=0,ps=[];
  var count=cfg.intensity==='festive'?80:cfg.intensity==='gentle'?26:50;
  function resize(){w=c.width=window.innerWidth;h=c.height=window.innerHeight;ps=[];for(var i=0;i<count;i++){ps.push({x:Math.random()*w,y:Math.random()*h,vy:cfg.effect==='lanterns'?-(0.5+Math.random()):0.6+Math.random()*1.2,vx:(Math.random()-0.5)*0.6,s:2+Math.random()*3.5,col:cfg.colors[i%cfg.colors.length]||'#fff'});}}
  resize();window.addEventListener('resize',resize);
  function loop(){ctx.clearRect(0,0,w,h);for(var i=0;i<ps.length;i++){var p=ps[i];p.x+=p.vx;p.y+=p.vy;if(p.y>h+10)p.y=-10;if(p.y<-10)p.y=h+10;if(p.x>w+10)p.x=-10;if(p.x<-10)p.x=w+10;ctx.fillStyle=p.col;ctx.globalAlpha=0.75;ctx.beginPath();ctx.arc(p.x,p.y,p.s,0,Math.PI*2);ctx.fill();}requestAnimationFrame(loop);}
  requestAnimationFrame(loop);
})();
</script>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  triggerDownload(blob, buildSafeFilename(sanitized, 'html'));
}
