import React, { useEffect, useRef } from 'react';
import type { EffectIntensity, ParticleEffect } from '../types/greeting';
import { createParticleSystem, stepAndDrawParticles, type Particle } from '../utils/particles';

interface ParticleCanvasProps {
  effect: ParticleEffect;
  intensity: EffectIntensity;
  colors: string[];
  className?: string;
}

export const ParticleCanvas: React.FC<ParticleCanvasProps> = ({
  effect,
  intensity,
  colors,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || effect === 'none') return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let particles: Particle[] = [];
    let rafId = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      particles = createParticleSystem(width, height, effect, intensity, colors);
    };

    resize();

    if (prefersReducedMotion) {
      // Draw a single serene static frame when reduced motion is requested
      ctx.clearRect(0, 0, width, height);
      stepAndDrawParticles(ctx, particles, width, height, 0.5);
      return;
    }

    const observer = new ResizeObserver(resize);
    if (canvas.parentElement) {
      observer.observe(canvas.parentElement);
    }

    const start = performance.now();
    const render = (now: number) => {
      ctx.clearRect(0, 0, width, height);
      stepAndDrawParticles(ctx, particles, width, height, (now - start) / 1000);
      rafId = window.requestAnimationFrame(render);
    };
    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [effect, intensity, colors]);

  if (effect === 'none') return null;

  return (
    <canvas
      ref={canvasRef}
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
      aria-hidden="true"
    />
  );
};
