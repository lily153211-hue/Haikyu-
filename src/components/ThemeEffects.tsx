import { useEffect, useRef } from 'react';
import type { DecorationLevel, ThemeId } from '../types';

export const THEME_BURST_EVENT = 'repair-theme-burst';

export function triggerThemeBurst(opts?: { x?: number; y?: number; count?: number }) {
  window.dispatchEvent(
    new CustomEvent(THEME_BURST_EVENT, {
      detail: opts || {},
    })
  );
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  decay: number;
  angle: number;
  spin: number;
  color: string;
  shape: 'dot' | 'star' | 'heart' | 'ring';
}

const PALETTES: Record<ThemeId, string[]> = {
  snow: ['#ffffff', '#bae6fd', '#dc2626', '#fbbf24', '#7dd3fc'],
  autumn: ['#b84a1e', '#d97706', '#f59e0b', '#ea580c', '#fde68a'],
  sakura: ['#f9a8d4', '#fbcfe8', '#ec4899', '#fda4af', '#ffffff'],
  forest: ['#22c55e', '#10b981', '#86efac', '#bae6fd', '#15803d'],
  midnight: ['#fde68a', '#93c5fd', '#c4b5fd', '#ffffff', '#fbbf24'],
  ocean: ['#22d3ee', '#a5f3fc', '#ffffff', '#0ea5e9', '#fbbf24'],
  lantern: ['#fbbf24', '#fb923c', '#ef4444', '#fef08a', '#f472b6'],
};

interface ThemeEffectsProps {
  theme: ThemeId;
  decorationLevel: DecorationLevel;
}

export function ThemeEffects({ theme, decorationLevel }: ThemeEffectsProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const themeRef = useRef(theme);
  const levelRef = useRef(decorationLevel);

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    levelRef.current = decorationLevel;
  }, [decorationLevel]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const particles: BurstParticle[] = [];
    let lastTrailAt = 0;

    const spawnBurst = (cx: number, cy: number, count: number, power = 4.6) => {
      if (levelRef.current === 'off') return;
      const colors = PALETTES[themeRef.current];
      const maxAdd = Math.min(count, 160 - particles.length);
      for (let i = 0; i < maxAdd; i++) {
        const theta = (Math.PI * 2 * i) / Math.max(1, count) + (Math.random() - 0.5) * 0.5;
        const speed = power * (0.45 + Math.random() * 0.9);
        const shapeRoll = Math.random();
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(theta) * speed,
          vy: Math.sin(theta) * speed - (themeRef.current === 'lantern' ? 1.8 : 0.8),
          size: 3.5 + Math.random() * 5.2,
          life: 1,
          decay: 0.016 + Math.random() * 0.016,
          angle: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 0.14,
          color: colors[Math.floor(Math.random() * colors.length)],
          shape:
            shapeRoll > 0.65
              ? 'star'
              : shapeRoll > 0.35
                ? themeRef.current === 'ocean'
                  ? 'ring'
                  : themeRef.current === 'sakura'
                    ? 'heart'
                    : 'dot'
                : 'dot',
        });
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (levelRef.current !== 'rich') return;
      const now = performance.now();
      if (now - lastTrailAt < 38) return;
      lastTrailAt = now;
      if (particles.length > 140) return;
      const colors = PALETTES[themeRef.current];
      particles.push({
        x: e.clientX + (Math.random() - 0.5) * 8,
        y: e.clientY + (Math.random() - 0.5) * 8,
        vx: (Math.random() - 0.5) * 0.8,
        vy: themeRef.current === 'ocean' || themeRef.current === 'lantern' ? -0.9 - Math.random() * 0.6 : 0.5 + Math.random() * 0.7,
        size: 2.2 + Math.random() * 3.4,
        life: 0.85,
        decay: 0.032 + Math.random() * 0.018,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.08,
        color: colors[Math.floor(Math.random() * colors.length)],
        shape: themeRef.current === 'ocean' ? 'ring' : themeRef.current === 'midnight' || themeRef.current === 'snow' ? 'star' : 'dot',
      });
    };

    const onPointerDown = (e: PointerEvent) => {
      if (levelRef.current === 'off') return;
      spawnBurst(e.clientX, e.clientY, levelRef.current === 'rich' ? 12 : 6, 3.6);
    };

    const onCustomBurst = (e: Event) => {
      if (levelRef.current === 'off') return;
      const detail = (e as CustomEvent<{ x?: number; y?: number; count?: number }>).detail || {};
      if (typeof detail.x === 'number' && typeof detail.y === 'number') {
        spawnBurst(detail.x, detail.y, detail.count || 32, 6.2);
      } else {
        // Multi-point celebratory shower across top & center
        spawnBurst(width * 0.25, height * 0.28, 26, 6.8);
        spawnBurst(width * 0.5, height * 0.22, 34, 7.2);
        spawnBurst(width * 0.75, height * 0.28, 26, 6.8);
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener(THEME_BURST_EVENT, onCustomBurst);

    let rafId = 0;

    const drawStar = (x: number, y: number, r: number) => {
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
        ctx.lineTo(x + Math.cos(a + Math.PI / 4) * (r * 0.32), y + Math.sin(a + Math.PI / 4) * (r * 0.32));
      }
      ctx.closePath();
      ctx.fill();
    };

    const tick = () => {
      ctx.clearRect(0, 0, width, height);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += themeRef.current === 'ocean' || themeRef.current === 'lantern' ? -0.02 : 0.08;
        p.vx *= 0.98;
        p.angle += p.spin;
        p.life -= p.decay;

        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.strokeStyle = p.color;

        if (p.shape === 'star') {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.angle);
          drawStar(0, 0, p.size * 1.25);
        } else if (p.shape === 'ring') {
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.stroke();
        } else if (p.shape === 'heart') {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.angle);
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size * 0.52, p.size * 0.85, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 0.72, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener(THEME_BURST_EVENT, onCustomBurst);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-40 h-full w-full"
      aria-hidden="true"
    />
  );
}
