import type { EffectIntensity, ParticleEffect } from '../types/greeting';

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  rotation: number;
  vRot: number;
  color: string;
  phase: number;
  kind: ParticleEffect;
}

const INTENSITY_COUNTS: Record<EffectIntensity, number> = {
  gentle: 28,
  balanced: 54,
  festive: 90,
};

export function createParticleSystem(
  width: number,
  height: number,
  effect: ParticleEffect,
  intensity: EffectIntensity,
  colors: string[]
): Particle[] {
  if (effect === 'none') return [];
  const count = INTENSITY_COUNTS[intensity];
  const palette = colors.length > 0 ? colors : ['#ffffff', '#e5c16c'];
  const particles: Particle[] = [];

  for (let i = 0; i < count; i++) {
    particles.push(spawnParticle(width, height, effect, palette, true));
  }
  return particles;
}

function spawnParticle(
  width: number,
  height: number,
  effect: ParticleEffect,
  palette: string[],
  randomY: boolean
): Particle {
  const color = palette[Math.floor(Math.random() * palette.length)];
  const x = Math.random() * width;
  const phase = Math.random() * Math.PI * 2;

  switch (effect) {
    case 'snow':
      return {
        x,
        y: randomY ? Math.random() * height : -12,
        vx: (Math.random() - 0.5) * 0.45,
        vy: 0.55 + Math.random() * 1.15,
        size: 1.8 + Math.random() * 3.8,
        alpha: 0.4 + Math.random() * 0.55,
        rotation: 0,
        vRot: 0,
        color,
        phase,
        kind: effect,
      };
    case 'sparkles':
    case 'starlight':
      return {
        x,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.25,
        vy: -0.15 - Math.random() * 0.35,
        size: effect === 'starlight' ? 2 + Math.random() * 4 : 1.5 + Math.random() * 3.2,
        alpha: 0.25 + Math.random() * 0.75,
        rotation: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 0.03,
        color,
        phase,
        kind: effect,
      };
    case 'confetti':
      return {
        x,
        y: randomY ? Math.random() * height : -14,
        vx: (Math.random() - 0.5) * 1.4,
        vy: 1.1 + Math.random() * 1.9,
        size: 4 + Math.random() * 5,
        alpha: 0.7 + Math.random() * 0.3,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.12,
        color,
        phase,
        kind: effect,
      };
    case 'lanterns':
      return {
        x,
        y: randomY ? Math.random() * height : height + 16,
        vx: (Math.random() - 0.5) * 0.4,
        vy: -(0.5 + Math.random() * 1.0),
        size: 2.5 + Math.random() * 4.5,
        alpha: 0.35 + Math.random() * 0.6,
        rotation: 0,
        vRot: 0,
        color,
        phase,
        kind: effect,
      };
    case 'petals':
      return {
        x,
        y: randomY ? Math.random() * height : -14,
        vx: 0.35 + (Math.random() - 0.5) * 0.9,
        vy: 0.65 + Math.random() * 1.05,
        size: 4 + Math.random() * 4.5,
        alpha: 0.5 + Math.random() * 0.4,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.05,
        color,
        phase,
        kind: effect,
      };
    default:
      return {
        x,
        y: randomY ? Math.random() * height : -10,
        vx: 0,
        vy: 0.6,
        size: 2,
        alpha: 0.5,
        rotation: 0,
        vRot: 0,
        color,
        phase,
        kind: effect,
      };
  }
}

export function stepAndDrawParticles(
  ctx: CanvasRenderingContext2D,
  particles: Particle[],
  width: number,
  height: number,
  timeSec: number
): void {
  for (const p of particles) {
    p.x += p.vx + Math.sin(timeSec * 1.4 + p.phase) * 0.35;
    p.y += p.vy;
    p.rotation += p.vRot;

    if (p.kind === 'lanterns') {
      if (p.y < -20) {
        p.y = height + 16;
        p.x = Math.random() * width;
      }
    } else if (p.kind === 'sparkles' || p.kind === 'starlight') {
      if (p.y < -16) {
        p.y = height + 10;
        p.x = Math.random() * width;
      }
    } else {
      if (p.y > height + 18) {
        p.y = -14;
        p.x = Math.random() * width;
      }
    }

    if (p.x < -20) p.x = width + 18;
    if (p.x > width + 20) p.x = -18;

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rotation);

    if (p.kind === 'snow') {
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, 0, p.size, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'lanterns') {
      const pulse = 0.7 + 0.3 * Math.sin(timeSec * 2.5 + p.phase);
      ctx.globalAlpha = p.alpha * pulse;
      const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, p.size * 2.4);
      grad.addColorStop(0, p.color);
      grad.addColorStop(1, 'rgba(255,200,100,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, p.size * 2.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'sparkles' || p.kind === 'starlight') {
      const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(timeSec * 2.2 + p.phase));
      ctx.globalAlpha = p.alpha * twinkle;
      ctx.fillStyle = p.color;
      const r = p.size * 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.quadraticCurveTo(0, 0, r, 0);
      ctx.quadraticCurveTo(0, 0, 0, r);
      ctx.quadraticCurveTo(0, 0, -r, 0);
      ctx.quadraticCurveTo(0, 0, 0, -r);
      ctx.fill();
    } else if (p.kind === 'confetti') {
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.62);
    } else if (p.kind === 'petals') {
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size * 0.9, p.size * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}
