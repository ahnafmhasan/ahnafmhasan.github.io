import React, { useEffect, useRef } from 'react';
import { AccentTone } from '../types/portfolio';

interface MinimalMotionBackdropProps {
  tone?: AccentTone;
  variant?: 'light' | 'map';
  density?: number;
}

interface FloatingBubble {
  x: number;
  y: number;
  radius: number;
  vx: number;
  vy: number;
  swayPhase: number;
  swaySpeed: number;
  swayAmp: number;
  alpha: number;
  kind: 'bubble' | 'ring' | 'dot';
  colorIdx: number;
}

const LIGHT_TONE_RGB: Record<AccentTone, [string, string, string]> = {
  slate: ['11, 51, 166', '37, 99, 235', '71, 85, 105'],
  cyan: ['14, 116, 144', '6, 182, 212', '8, 145, 178'],
  emerald: ['4, 120, 87', '16, 185, 129', '5, 150, 105'],
  violet: ['91, 33, 182', '139, 92, 246', '109, 40, 217'],
  amber: ['180, 83, 9', '217, 119, 6', '245, 158, 11'],
  rose: ['190, 18, 60', '225, 29, 72', '159, 18, 57'],
};

const MAP_RGB: [string, string, string] = ['124, 163, 255', '56, 189, 248', '191, 219, 254'];

export function MinimalMotionBackdrop({
  tone = 'slate',
  variant = 'light',
  density = 19,
}: MinimalMotionBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const palette = variant === 'map' ? MAP_RGB : LIGHT_TONE_RGB[tone] || LIGHT_TONE_RGB.slate;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const count = prefersReduced ? Math.min(12, density) : density;
    const bubbles: FloatingBubble[] = Array.from({ length: count }, (_, i) => {
      const roll = Math.random();
      const kind: FloatingBubble['kind'] =
        roll < 0.56 ? 'bubble' : roll < 0.84 ? 'ring' : 'dot';
      const radius =
        kind === 'dot'
          ? 2.2 + Math.random() * 2.8
          : kind === 'ring'
            ? 14 + Math.random() * 26
            : 10 + Math.random() * 28;

      return {
        x: Math.random() * width,
        y: Math.random() * height,
        radius,
        vx: (Math.random() - 0.5) * 0.16,
        vy: -(0.18 + Math.random() * 0.38),
        swayPhase: Math.random() * Math.PI * 2,
        swaySpeed: 0.008 + Math.random() * 0.012,
        swayAmp: 0.18 + Math.random() * 0.36,
        alpha:
          variant === 'map'
            ? 0.08 + Math.random() * 0.14
            : kind === 'dot'
              ? 0.14 + Math.random() * 0.16
              : 0.065 + Math.random() * 0.095,
        kind,
        colorIdx: i % palette.length,
      };
    });

    const drawBubble = (b: FloatingBubble) => {
      const rgb = palette[b.colorIdx];

      if (b.kind === 'dot') {
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${rgb}, ${b.alpha})`;
        ctx.fill();
        return;
      }

      if (b.kind === 'ring') {
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${rgb}, ${b.alpha * 1.45})`;
        ctx.lineWidth = 1.2;
        ctx.stroke();
        return;
      }

      // Soft translucent soap/glass bubble with subtle top-left specular gleam
      const grad = ctx.createRadialGradient(
        b.x - b.radius * 0.3,
        b.y - b.radius * 0.32,
        b.radius * 0.1,
        b.x,
        b.y,
        b.radius
      );
      if (variant === 'map') {
        grad.addColorStop(0, `rgba(255, 255, 255, ${b.alpha * 0.9})`);
        grad.addColorStop(0.55, `rgba(${rgb}, ${b.alpha * 0.45})`);
        grad.addColorStop(1, `rgba(${rgb}, ${b.alpha * 0.06})`);
      } else {
        grad.addColorStop(0, `rgba(255, 255, 255, ${Math.min(0.65, b.alpha * 3.8)})`);
        grad.addColorStop(0.55, `rgba(${rgb}, ${b.alpha * 0.72})`);
        grad.addColorStop(1, `rgba(${rgb}, ${b.alpha * 0.22})`);
      }

      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.strokeStyle =
        variant === 'map'
          ? `rgba(${rgb}, ${b.alpha * 0.9})`
          : `rgba(${rgb}, ${b.alpha * 1.1})`;
      ctx.lineWidth = 0.95;
      ctx.stroke();

      // Tiny inner specular highlight dot
      if (b.radius > 13) {
        ctx.beginPath();
        ctx.arc(
          b.x - b.radius * 0.34,
          b.y - b.radius * 0.34,
          Math.max(1.5, b.radius * 0.14),
          0,
          Math.PI * 2
        );
        ctx.fillStyle =
          variant === 'map'
            ? `rgba(255, 255, 255, ${b.alpha * 1.2})`
            : `rgba(255, 255, 255, 0.55)`;
        ctx.fill();
      }
    };

    const renderFrame = () => {
      ctx.clearRect(0, 0, width, height);
      for (const b of bubbles) {
        if (!prefersReduced) {
          b.swayPhase += b.swaySpeed;
          b.x += b.vx + Math.sin(b.swayPhase) * b.swayAmp;
          b.y += b.vy;

          if (b.y < -b.radius - 16) {
            b.y = height + b.radius + 12;
            b.x = Math.random() * width;
          }
          if (b.x < -b.radius - 16) b.x = width + b.radius + 12;
          if (b.x > width + b.radius + 16) b.x = -b.radius - 12;
        }
        drawBubble(b);
      }
    };

    if (prefersReduced) {
      renderFrame();
      window.addEventListener('resize', resize);
      return () => window.removeEventListener('resize', resize);
    }

    let rafId = 0;
    const loop = () => {
      renderFrame();
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    window.addEventListener('resize', resize);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [tone, variant, density]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-[1] select-none"
      aria-hidden="true"
    />
  );
}
