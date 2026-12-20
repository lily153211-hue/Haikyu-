import { useEffect, useRef } from 'react';
import type { DecorationLevel, ThemeId } from '../types';

interface ThemeBackdropProps {
  theme: ThemeId;
  decorationLevel: DecorationLevel;
}

interface Particle {
  x: number;
  y: number;
  size: number;
  speedY: number;
  speedX: number;
  angle: number;
  spin: number;
  opacity: number;
  phase: number;
  color: string;
  kind: number;
}

export function ThemeBackdrop({ theme, decorationLevel }: ThemeBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || decorationLevel === 'off') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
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

    const density = decorationLevel === 'rich' ? 1 : 0.42;

    const countMap: Record<ThemeId, number> = {
      snow: 95,
      autumn: 42,
      sakura: 48,
      forest: 65,
      midnight: 110,
      ocean: 45,
      lantern: 26,
    };

    const count = Math.max(8, Math.round(countMap[theme] * density));

    const makeParticle = (randomY = true): Particle => {
      const x = Math.random() * width;
      const y = randomY ? Math.random() * height : theme === 'ocean' || theme === 'lantern' ? height + 40 : -30;
      const phase = Math.random() * Math.PI * 2;

      switch (theme) {
        case 'snow':
          return {
            x,
            y,
            size: 1.8 + Math.random() * 5.2,
            speedY: 0.45 + Math.random() * 1.15,
            speedX: -0.35 + Math.random() * 0.7,
            angle: Math.random() * Math.PI * 2,
            spin: (Math.random() - 0.5) * 0.025,
            opacity: 0.45 + Math.random() * 0.5,
            phase,
            color: Math.random() > 0.28 ? '#ffffff' : '#bae6fd',
            kind: Math.random() > 0.76 ? 1 : 0, // 1 = detailed snowflake crystal
          };
        case 'autumn': {
          const palette = ['#b84a1e', '#d97706', '#c2410c', '#eab308', '#9a3412'];
          return {
            x,
            y,
            size: 7 + Math.random() * 10,
            speedY: 0.65 + Math.random() * 1.0,
            speedX: 0.35 + Math.random() * 0.75,
            angle: Math.random() * Math.PI * 2,
            spin: (Math.random() - 0.5) * 0.035,
            opacity: 0.62 + Math.random() * 0.32,
            phase,
            color: palette[Math.floor(Math.random() * palette.length)],
            kind: Math.random() > 0.45 ? 1 : 0,
          };
        }
        case 'sakura': {
          const palette = ['#f9a8d4', '#fbcfe8', '#f472b6', '#fda4af', '#ffe4e6'];
          return {
            x,
            y,
            size: 5 + Math.random() * 7.5,
            speedY: 0.5 + Math.random() * 0.85,
            speedX: 0.45 + Math.random() * 0.8,
            angle: Math.random() * Math.PI * 2,
            spin: (Math.random() - 0.5) * 0.03,
            opacity: 0.65 + Math.random() * 0.3,
            phase,
            color: palette[Math.floor(Math.random() * palette.length)],
            kind: 0,
          };
        }
        case 'forest':
          return {
            x,
            y,
            size: Math.random() > 0.82 ? 3 + Math.random() * 3.5 : 10 + Math.random() * 16,
            speedY: Math.random() > 0.82 ? 0.15 + Math.random() * 0.35 : 4.2 + Math.random() * 3.4,
            speedX: -0.9,
            angle: 0,
            spin: 0,
            opacity: 0.18 + Math.random() * 0.35,
            phase,
            color: Math.random() > 0.82 ? '#34d399' : '#0f766e',
            kind: Math.random() > 0.82 ? 1 : 0, // 1 = dew orb, 0 = rain streak
          };
        case 'midnight':
          return {
            x,
            y: randomY ? Math.random() * height : Math.random() * height * 0.85,
            size: 0.9 + Math.random() * 2.6,
            speedY: 0,
            speedX: 0,
            angle: 0,
            spin: 0.015 + Math.random() * 0.03,
            opacity: 0.3 + Math.random() * 0.7,
            phase,
            color: Math.random() > 0.65 ? '#fde68a' : '#dbeafe',
            kind: Math.random() > 0.86 ? 1 : 0,
          };
        case 'ocean':
          return {
            x,
            y,
            size: 3 + Math.random() * 10,
            speedY: -(0.3 + Math.random() * 0.75),
            speedX: 0,
            angle: 0,
            spin: 0,
            opacity: 0.22 + Math.random() * 0.38,
            phase,
            color: Math.random() > 0.4 ? '#ffffff' : '#67e8f9',
            kind: 0,
          };
        case 'lantern':
          return {
            x,
            y,
            size: Math.random() > 0.35 ? 10 + Math.random() * 13 : 2 + Math.random() * 3,
            speedY: -(0.28 + Math.random() * 0.55),
            speedX: (Math.random() - 0.5) * 0.2,
            angle: 0,
            spin: 0,
            opacity: 0.55 + Math.random() * 0.4,
            phase,
            color: Math.random() > 0.45 ? '#fbbf24' : '#fb923c',
            kind: Math.random() > 0.35 ? 1 : 0, // 1 = sky lantern, 0 = ember
          };
      }
    };

    const particles: Particle[] = Array.from({ length: count }, () => makeParticle(true));
    let shootingStar: { x: number; y: number; vx: number; vy: number; life: number } | null = null;
    let frame = 0;

    const drawSnowflakeCrystal = (p: Particle) => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 1.25;
      ctx.globalAlpha = p.opacity;
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -p.size);
        ctx.moveTo(0, -p.size * 0.58);
        ctx.lineTo(-p.size * 0.26, -p.size * 0.8);
        ctx.moveTo(0, -p.size * 0.58);
        ctx.lineTo(p.size * 0.26, -p.size * 0.8);
        ctx.stroke();
        ctx.rotate(Math.PI / 3);
      }
      ctx.restore();
    };

    const drawAutumnLeaf = (p: Particle) => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.globalAlpha = p.opacity;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      if (p.kind === 1) {
        // Stylized maple leaf
        const s = p.size;
        ctx.moveTo(0, -s);
        ctx.lineTo(s * 0.25, -s * 0.35);
        ctx.lineTo(s * 0.9, -s * 0.45);
        ctx.lineTo(s * 0.48, s * 0.1);
        ctx.lineTo(s * 0.72, s * 0.55);
        ctx.lineTo(0, s * 0.3);
        ctx.lineTo(-s * 0.72, s * 0.55);
        ctx.lineTo(-s * 0.48, s * 0.1);
        ctx.lineTo(-s * 0.9, -s * 0.45);
        ctx.lineTo(-s * 0.25, -s * 0.35);
      } else {
        // Oval leaf
        ctx.ellipse(0, 0, p.size * 0.5, p.size * 0.95, 0, 0, Math.PI * 2);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(0, -p.size * 0.65);
      ctx.lineTo(0, p.size * 0.65);
      ctx.stroke();
      ctx.restore();
    };

    const drawSakuraPetal = (p: Particle) => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.globalAlpha = p.opacity;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      const s = p.size;
      ctx.moveTo(0, s * 0.8);
      ctx.bezierCurveTo(-s, s * 0.2, -s * 0.9, -s * 0.9, -s * 0.18, -s * 0.75);
      ctx.lineTo(0, -s * 0.45);
      ctx.lineTo(s * 0.18, -s * 0.75);
      ctx.bezierCurveTo(s * 0.9, -s * 0.9, s, s * 0.2, 0, s * 0.8);
      ctx.fill();
      ctx.restore();
    };

    const drawLantern = (p: Particle) => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.globalAlpha = p.opacity;
      const w = p.size;
      const h = p.size * 1.28;
      const grad = ctx.createRadialGradient(0, h * 0.1, 1, 0, h * 0.1, w * 1.4);
      grad.addColorStop(0, 'rgba(254, 240, 138, 0.9)');
      grad.addColorStop(0.5, 'rgba(251, 146, 60, 0.42)');
      grad.addColorStop(1, 'rgba(251, 146, 60, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, w * 1.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(-w * 0.46, -h * 0.45);
      ctx.quadraticCurveTo(0, -h * 0.62, w * 0.46, -h * 0.45);
      ctx.lineTo(w * 0.34, h * 0.46);
      ctx.quadraticCurveTo(0, h * 0.56, -w * 0.34, h * 0.46);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.arc(0, h * 0.18, w * 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const tick = () => {
      frame += 1;
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        if (theme === 'snow') {
          p.y += p.speedY;
          p.x += p.speedX + Math.sin(frame * 0.015 + p.phase) * 0.45;
          p.angle += p.spin;
          if (p.kind === 1) {
            drawSnowflakeCrystal(p);
          } else {
            ctx.save();
            ctx.globalAlpha = p.opacity;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          if (p.y > height + 20 || p.x < -25 || p.x > width + 25) {
            particles[i] = makeParticle(false);
          }
        } else if (theme === 'autumn') {
          p.y += p.speedY;
          p.x += p.speedX + Math.sin(frame * 0.02 + p.phase) * 0.9;
          p.angle += p.spin;
          drawAutumnLeaf(p);
          if (p.y > height + 30 || p.x > width + 30) {
            particles[i] = makeParticle(false);
            particles[i].x = Math.random() * width * 0.9;
          }
        } else if (theme === 'sakura') {
          p.y += p.speedY;
          p.x += p.speedX + Math.cos(frame * 0.018 + p.phase) * 0.6;
          p.angle += p.spin;
          drawSakuraPetal(p);
          if (p.y > height + 25 || p.x > width + 25) {
            particles[i] = makeParticle(false);
            particles[i].x = Math.random() * width * 0.9;
          }
        } else if (theme === 'forest') {
          if (p.kind === 1) {
            p.y += p.speedY;
            p.x += Math.sin(frame * 0.01 + p.phase) * 0.25;
            ctx.save();
            ctx.globalAlpha = p.opacity * (0.65 + 0.35 * Math.sin(frame * 0.03 + p.phase));
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
            if (p.y > height + 20) particles[i] = makeParticle(false);
          } else {
            p.y += p.speedY;
            p.x += p.speedX;
            ctx.save();
            ctx.globalAlpha = p.opacity;
            ctx.strokeStyle = p.color;
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p.x - 4, p.y + p.size);
            ctx.stroke();
            ctx.restore();
            if (p.y > height + 30 || p.x < -20) {
              particles[i] = makeParticle(false);
              particles[i].x = Math.random() * (width + 120);
            }
          }
        } else if (theme === 'midnight') {
          const twinkle = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(frame * p.spin + p.phase));
          ctx.save();
          ctx.globalAlpha = p.opacity * twinkle;
          ctx.fillStyle = p.color;
          if (p.kind === 1) {
            const s = p.size * 2.2;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y - s);
            ctx.lineTo(p.x + s * 0.24, p.y - s * 0.24);
            ctx.lineTo(p.x + s, p.y);
            ctx.lineTo(p.x + s * 0.24, p.y + s * 0.24);
            ctx.lineTo(p.x, p.y + s);
            ctx.lineTo(p.x - s * 0.24, p.y + s * 0.24);
            ctx.lineTo(p.x - s, p.y);
            ctx.lineTo(p.x - s * 0.24, p.y - s * 0.24);
            ctx.closePath();
            ctx.fill();
          } else {
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        } else if (theme === 'ocean') {
          p.y += p.speedY;
          p.x += Math.sin(frame * 0.02 + p.phase) * 0.45;
          ctx.save();
          ctx.globalAlpha = p.opacity;
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.28)';
          ctx.beginPath();
          ctx.arc(p.x - p.size * 0.3, p.y - p.size * 0.3, p.size * 0.24, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          if (p.y < -30) particles[i] = makeParticle(false);
        } else if (theme === 'lantern') {
          p.y += p.speedY;
          p.x += p.speedX + Math.sin(frame * 0.014 + p.phase) * 0.3;
          if (p.kind === 1) {
            drawLantern(p);
          } else {
            ctx.save();
            ctx.globalAlpha = p.opacity * (0.5 + 0.5 * Math.sin(frame * 0.05 + p.phase));
            ctx.fillStyle = '#fde68a';
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          if (p.y < -50) particles[i] = makeParticle(false);
        }
      }

      // Occasional shooting star for midnight theme
      if (theme === 'midnight' && decorationLevel === 'rich') {
        if (!shootingStar && frame % 260 === 90) {
          shootingStar = {
            x: Math.random() * width * 0.7,
            y: Math.random() * height * 0.3,
            vx: 8,
            vy: 3.6,
            life: 1,
          };
        }
        if (shootingStar) {
          ctx.save();
          const grad = ctx.createLinearGradient(
            shootingStar.x,
            shootingStar.y,
            shootingStar.x - 95,
            shootingStar.y - 42
          );
          grad.addColorStop(0, `rgba(254, 240, 138, ${shootingStar.life})`);
          grad.addColorStop(1, 'rgba(254, 240, 138, 0)');
          ctx.strokeStyle = grad;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(shootingStar.x, shootingStar.y);
          ctx.lineTo(shootingStar.x - 95, shootingStar.y - 42);
          ctx.stroke();
          ctx.restore();
          shootingStar.x += shootingStar.vx;
          shootingStar.y += shootingStar.vy;
          shootingStar.life -= 0.024;
          if (shootingStar.life <= 0) shootingStar = null;
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [theme, decorationLevel]);

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      {/* Ambient theme glow */}
      {theme === 'snow' && (
        <div
          className="absolute inset-0 opacity-60"
          style={{
            background:
              'radial-gradient(circle at 12% 10%, rgba(186,230,253,0.7), transparent 36%), radial-gradient(circle at 88% 8%, rgba(224,242,254,0.8), transparent 32%)',
          }}
        />
      )}
      {theme === 'autumn' && (
        <div
          className="absolute inset-0 opacity-55"
          style={{
            background:
              'radial-gradient(circle at 10% 6%, rgba(251,191,36,0.28), transparent 38%), radial-gradient(circle at 90% 85%, rgba(234,88,12,0.16), transparent 40%)',
          }}
        />
      )}
      {theme === 'sakura' && (
        <div
          className="absolute inset-0 opacity-65"
          style={{
            background:
              'radial-gradient(circle at 88% 8%, rgba(244,114,182,0.22), transparent 38%), radial-gradient(circle at 8% 86%, rgba(251,207,232,0.45), transparent 40%)',
          }}
        />
      )}
      {theme === 'midnight' && (
        <div
          className="absolute inset-0 opacity-70"
          style={{
            background:
              'radial-gradient(ellipse at 25% 12%, rgba(56,189,248,0.18), transparent 45%), radial-gradient(ellipse at 80% 18%, rgba(167,243,208,0.14), transparent 42%)',
          }}
        />
      )}
      {theme === 'lantern' && (
        <div
          className="absolute inset-0 opacity-75"
          style={{
            background:
              'radial-gradient(circle at 50% 95%, rgba(245,158,11,0.25), transparent 46%), radial-gradient(circle at 15% 12%, rgba(217,70,239,0.14), transparent 36%)',
          }}
        />
      )}

      {/* Rich SVG Corner & Garland Decorations */}
      {decorationLevel === 'rich' && theme === 'snow' && (
        <>
          {/* Fairy lights garland along top edge */}
          <svg
            className="absolute top-0 left-0 w-full h-24 opacity-90"
            viewBox="0 0 1440 100"
            preserveAspectRatio="none"
          >
            <path
              d="M0,12 Q180,62 360,16 T720,20 T1080,16 T1440,22"
              fill="none"
              stroke="rgba(56,114,168,0.35)"
              strokeWidth="2"
            />
            {[90, 180, 270, 450, 540, 630, 810, 900, 990, 1170, 1260, 1350].map((cx, idx) => (
              <g key={cx} className="anim-twinkle" style={{ animationDelay: `${idx * 0.28}s` }}>
                <circle
                  cx={cx}
                  cy={idx % 3 === 1 ? 42 : 30}
                  r="10"
                  fill={idx % 2 === 0 ? 'rgba(251,191,36,0.26)' : 'rgba(186,230,253,0.45)'}
                />
                <circle
                  cx={cx}
                  cy={idx % 3 === 1 ? 42 : 30}
                  r="3.8"
                  fill={idx % 2 === 0 ? '#fde68a' : '#e0f2fe'}
                />
              </g>
            ))}
          </svg>
          {/* Flying Santa Sleigh with Reindeer gliding across the sky */}
          <div className="hidden sm:block absolute top-20 left-0 z-[1] anim-sleigh" aria-hidden="true">
            <svg width="240" height="72" viewBox="0 0 240 72" className="drop-shadow-sm">
              {/* Sparkle trail behind sleigh */}
              <circle cx="8" cy="48" r="2.5" fill="#fde68a" opacity="0.65" className="anim-twinkle" />
              <circle cx="20" cy="42" r="2" fill="#ffffff" opacity="0.8" />
              <circle cx="30" cy="51" r="1.8" fill="#fbbf24" opacity="0.7" />
              {/* Sleigh runners */}
              <path d="M40,56 Q72,62 104,56 Q116,53 118,46" fill="none" stroke="#b45309" strokeWidth="3" strokeLinecap="round" />
              <line x1="56" y1="50" x2="56" y2="57" stroke="#b45309" strokeWidth="2.5" />
              <line x1="88" y1="50" x2="88" y2="57" stroke="#b45309" strokeWidth="2.5" />
              {/* Sleigh body */}
              <path d="M38,34 L46,52 L98,52 L106,36 Q94,38 88,42 L56,42 Q46,42 38,34 Z" fill="#dc2626" stroke="#991b1b" strokeWidth="1.6" />
              <path d="M40,38 L104,38" stroke="#fbbf24" strokeWidth="2" opacity="0.85" />
              {/* Gift sack inside sleigh */}
              <circle cx="56" cy="34" r="9" fill="#92400e" />
              <rect x="61" y="29" width="8" height="8" rx="1" fill="#16a34a" />
              <rect x="64" y="29" width="2" height="8" fill="#fbbf24" />
              {/* Mini Santa in sleigh */}
              <circle cx="78" cy="31" r="6" fill="#dc2626" />
              <circle cx="78" cy="22" r="5" fill="#fed7aa" />
              <path d="M74,24 Q78,29 82,24" fill="#ffffff" />
              <path d="M73,19 Q78,10 85,18 Z" fill="#dc2626" />
              <circle cx="85" cy="18" r="2.2" fill="#ffffff" />
              {/* Reins */}
              <path d="M98,42 Q128,44 152,36" fill="none" stroke="#f59e0b" strokeWidth="1.5" />
              <path d="M152,36 Q178,38 198,34" fill="none" stroke="#f59e0b" strokeWidth="1.3" />
              {/* Reindeer 1 */}
              <g transform="translate(142,24)">
                <ellipse cx="16" cy="18" rx="13" ry="6.5" fill="#92400e" />
                <circle cx="29" cy="11" r="5" fill="#92400e" />
                <circle cx="34" cy="11" r="2" fill="#dc2626" />
                <path d="M27,7 L24,1 M27,7 L30,2 M30,6 L34,1" stroke="#78350f" strokeWidth="1.5" strokeLinecap="round" fill="none" />
                <line x1="8" y1="23" x2="5" y2="33" stroke="#78350f" strokeWidth="2.4" strokeLinecap="round" />
                <line x1="14" y1="23" x2="17" y2="33" stroke="#78350f" strokeWidth="2.4" strokeLinecap="round" />
                <line x1="22" y1="23" x2="26" y2="32" stroke="#78350f" strokeWidth="2.4" strokeLinecap="round" />
              </g>
              {/* Reindeer 2 (Rudolph lead) */}
              <g transform="translate(188,20)">
                <ellipse cx="16" cy="18" rx="13" ry="6.5" fill="#b45309" />
                <circle cx="29" cy="11" r="5" fill="#b45309" />
                <circle cx="35" cy="11" r="2.6" fill="#ef4444" className="anim-twinkle" />
                <path d="M27,7 L24,1 M27,7 L30,2 M30,6 L34,1" stroke="#78350f" strokeWidth="1.5" strokeLinecap="round" fill="none" />
                <line x1="8" y1="23" x2="5" y2="33" stroke="#78350f" strokeWidth="2.4" strokeLinecap="round" />
                <line x1="14" y1="23" x2="17" y2="33" stroke="#78350f" strokeWidth="2.4" strokeLinecap="round" />
                <line x1="22" y1="23" x2="26" y2="32" stroke="#78350f" strokeWidth="2.4" strokeLinecap="round" />
              </g>
            </svg>
          </div>

          {/* Decorative pine & snowflake corner (top-left) */}
          <svg className="hidden md:block absolute top-14 left-0 w-52 h-52 opacity-60" viewBox="0 0 220 220">
            <path
              d="M-10,10 Q70,20 130,90 M20,0 Q60,55 95,120 M0,45 Q55,70 110,115"
              stroke="#15803d"
              strokeWidth="4"
              fill="none"
              strokeLinecap="round"
              opacity="0.7"
            />
            <circle cx="95" cy="120" r="14" fill="none" stroke="#93c5fd" strokeWidth="1.5" />
            <circle cx="62" cy="54" r="6" fill="#dc2626" />
            <circle cx="88" cy="72" r="5" fill="#fbbf24" />
            <circle cx="130" cy="90" r="8" fill="#ffffff" opacity="0.9" />
            <circle cx="52" cy="62" r="6" fill="#ffffff" opacity="0.9" />
            <circle cx="38" cy="28" r="7" fill="#e0f2fe" />
          </svg>

          {/* Bottom-left Snowy Pine Forest */}
          <svg className="hidden sm:block absolute bottom-0 left-0 w-64 h-60 opacity-90" viewBox="0 0 260 240">
            <path d="M0,240 L0,185 Q75,162 150,200 T260,218 L260,240 Z" fill="#ffffff" opacity="0.94" />
            <path d="M0,240 L0,205 Q95,186 190,224 L260,240 Z" fill="#e0f2fe" opacity="0.88" />
            {/* Left tall pine tree */}
            <rect x="44" y="182" width="14" height="24" rx="2" fill="#7c2d12" />
            <polygon points="51,78 14,138 88,138" fill="#166534" />
            <polygon points="51,106 6,164 96,164" fill="#15803d" />
            <polygon points="51,134 0,188 102,188" fill="#14532d" />
            <path d="M14,138 Q32,128 51,138 T88,138" fill="none" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" opacity="0.85" />
            <path d="M6,164 Q28,154 51,164 T96,164" fill="none" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" opacity="0.8" />
            <circle cx="36" cy="148" r="4" fill="#dc2626" />
            <circle cx="66" cy="152" r="4" fill="#fbbf24" className="anim-twinkle" />
            <circle cx="48" cy="176" r="4.5" fill="#dc2626" className="anim-twinkle" />
            <circle cx="72" cy="178" r="4" fill="#38bdf8" />
            {/* Smaller second pine tree */}
            <rect x="114" y="190" width="10" height="18" rx="2" fill="#7c2d12" />
            <polygon points="119,118 90,162 148,162" fill="#15803d" />
            <polygon points="119,144 82,192 156,192" fill="#14532d" />
            <path d="M90,162 Q104,154 119,162 T148,162" fill="none" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" opacity="0.82" />
            <circle cx="112" cy="152" r="3.5" fill="#fbbf24" />
            <circle cx="132" cy="176" r="3.5" fill="#dc2626" />
            <circle cx="104" cy="178" r="3" fill="#ffffff" />
          </svg>

          {/* Bottom-right Grand Christmas Tree + Waving Santa Claus + Gift Boxes */}
          <svg className="hidden sm:block absolute bottom-0 right-0 w-[390px] h-[270px] opacity-95" viewBox="0 0 390 270">
            {/* Soft snowdrifts */}
            <path d="M0,270 Q95,204 205,232 T390,192 L390,270 Z" fill="#ffffff" opacity="0.95" />
            <path d="M30,270 Q150,218 270,242 T390,216 L390,270 Z" fill="#e0f2fe" opacity="0.9" />

            {/* Background smaller snowy pine */}
            <rect x="332" y="196" width="12" height="22" rx="2" fill="#7c2d12" />
            <polygon points="338,118 302,172 374,172" fill="#15803d" opacity="0.85" />
            <polygon points="338,144 294,200 382,200" fill="#14532d" opacity="0.85" />
            <path d="M302,172 Q320,162 338,172 T374,172" fill="none" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" opacity="0.85" />

            {/* Grand Decorated Christmas Tree */}
            <rect x="262" y="206" width="20" height="32" rx="3" fill="#7c2d12" />
            <polygon points="272,42 208,132 336,132" fill="#16a34a" />
            <polygon points="272,78 194,168 350,168" fill="#15803d" />
            <polygon points="272,118 180,208 364,208" fill="#14532d" />
            {/* Gold tinsel garland curves */}
            <path d="M236,104 Q272,120 308,104" fill="none" stroke="#fbbf24" strokeWidth="2.8" strokeLinecap="round" opacity="0.85" />
            <path d="M214,142 Q272,164 330,142" fill="none" stroke="#fbbf24" strokeWidth="3" strokeLinecap="round" opacity="0.85" />
            <path d="M196,184 Q272,208 348,184" fill="none" stroke="#fbbf24" strokeWidth="3.2" strokeLinecap="round" opacity="0.85" />
            {/* Snow trim on tree */}
            <path d="M208,132 Q240,120 272,132 T336,132" fill="none" stroke="#ffffff" strokeWidth="4.2" strokeLinecap="round" opacity="0.84" />
            <path d="M194,168 Q232,155 272,168 T350,168" fill="none" stroke="#ffffff" strokeWidth="4.2" strokeLinecap="round" opacity="0.8" />
            {/* Glowing tree star */}
            <circle cx="272" cy="40" r="18" fill="#fef08a" opacity="0.35" className="anim-twinkle" />
            <polygon points="272,20 278,34 293,35 282,45 285,60 272,52 259,60 262,45 251,35 266,34" fill="#fbbf24" stroke="#f59e0b" strokeWidth="1" className="anim-twinkle" />
            {/* Multi-color twinkling ornaments */}
            <circle cx="256" cy="108" r="5.5" fill="#dc2626" className="anim-twinkle" />
            <circle cx="290" cy="118" r="5" fill="#fbbf24" />
            <circle cx="236" cy="152" r="6" fill="#fbbf24" className="anim-twinkle" />
            <circle cx="274" cy="148" r="5.5" fill="#dc2626" />
            <circle cx="308" cy="156" r="5" fill="#38bdf8" className="anim-twinkle" />
            <circle cx="218" cy="190" r="6" fill="#dc2626" />
            <circle cx="256" cy="192" r="5.5" fill="#fbbf24" className="anim-twinkle" />
            <circle cx="292" cy="188" r="6" fill="#dc2626" className="anim-twinkle" />
            <circle cx="326" cy="194" r="5" fill="#38bdf8" />
            <circle cx="248" cy="78" r="4" fill="#fef08a" className="anim-twinkle" />
            <circle cx="294" cy="86" r="4" fill="#f43f5e" />

            {/* Cute Waving Santa Claus standing left of the tree */}
            <g transform="translate(88, 128)">
              {/* Toy sack over shoulder */}
              <ellipse cx="14" cy="64" rx="22" ry="26" fill="#92400e" stroke="#78350f" strokeWidth="1.5" />
              <rect x="4" y="34" width="12" height="12" rx="2" fill="#16a34a" transform="rotate(-14 10 40)" />
              <rect x="8" y="33" width="3" height="12" fill="#fbbf24" transform="rotate(-14 10 40)" />
              {/* Boots */}
              <ellipse cx="42" cy="108" rx="11" ry="6" fill="#1f2937" />
              <ellipse cx="64" cy="108" rx="11" ry="6" fill="#1f2937" />
              {/* Legs */}
              <rect x="36" y="92" width="12" height="15" rx="4" fill="#dc2626" />
              <rect x="58" y="92" width="12" height="15" rx="4" fill="#dc2626" />
              {/* Round belly coat */}
              <ellipse cx="53" cy="74" rx="28" ry="26" fill="#dc2626" stroke="#991b1b" strokeWidth="1.5" />
              {/* White vertical coat trim */}
              <rect x="49" y="50" width="8" height="46" rx="4" fill="#ffffff" />
              {/* Coat bottom fluffy hem */}
              <rect x="27" y="90" width="52" height="10" rx="5" fill="#ffffff" />
              {/* Black belt & gold buckle */}
              <rect x="27" y="72" width="52" height="8" rx="3" fill="#1f2937" />
              <rect x="46" y="69" width="14" height="14" rx="2.5" fill="none" stroke="#fbbf24" strokeWidth="3" />
              {/* Left arm holding sack */}
              <path d="M30,60 Q18,62 16,74" stroke="#dc2626" strokeWidth="11" strokeLinecap="round" fill="none" />
              <circle cx="16" cy="75" r="5.5" fill="#ffffff" />
              {/* Right arm waving happily */}
              <g className="anim-santa-wave">
                <path d="M76,60 Q92,48 94,32" stroke="#dc2626" strokeWidth="11" strokeLinecap="round" fill="none" />
                <circle cx="94" cy="30" r="5.8" fill="#ffffff" />
                <circle cx="95" cy="24" r="5" fill="#dc2626" />
              </g>
              {/* Head */}
              <circle cx="53" cy="34" r="18" fill="#fed7aa" stroke="#fdba74" strokeWidth="1.2" />
              {/* Rosy cheeks */}
              <circle cx="42" cy="37" r="4" fill="#fca5a5" opacity="0.65" />
              <circle cx="64" cy="37" r="4" fill="#fca5a5" opacity="0.65" />
              {/* Eyes */}
              <circle cx="46" cy="31" r="2.2" fill="#1f2937" />
              <circle cx="60" cy="31" r="2.2" fill="#1f2937" />
              {/* Big fluffy beard */}
              <path d="M34,36 Q34,64 53,66 Q72,64 72,36 Q62,46 53,42 Q44,46 34,36 Z" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1.2" />
              {/* Mustache & button nose */}
              <ellipse cx="47" cy="40" rx="6" ry="3.2" transform="rotate(-12 47 40)" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="0.6" />
              <ellipse cx="59" cy="40" rx="6" ry="3.2" transform="rotate(12 59 40)" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="0.6" />
              <circle cx="53" cy="37" r="3.4" fill="#f87171" />
              {/* Santa Hat */}
              <path d="M35,24 C38,4 58,-2 78,12 C72,18 72,22 72,24 Z" fill="#dc2626" stroke="#991b1b" strokeWidth="1.2" />
              <rect x="33" y="19" width="40" height="9" rx="4.5" fill="#ffffff" stroke="#dbeafe" strokeWidth="1" />
              <circle cx="79" cy="14" r="5.5" fill="#ffffff" stroke="#dbeafe" strokeWidth="1" />
            </g>

            {/* Wrapped Red, Gold & Blue Gift Boxes */}
            <g>
              <rect x="190" y="210" width="38" height="32" rx="3" fill="#dc2626" />
              <rect x="206" y="210" width="6" height="32" fill="#fbbf24" />
              <rect x="190" y="223" width="38" height="6" fill="#fbbf24" />
              <path d="M209,210 C200,200 196,206 209,210 C222,200 218,206 209,210" fill="#fbbf24" />
            </g>
            <g>
              <rect x="296" y="216" width="34" height="28" rx="3" fill="#1d6fa5" />
              <rect x="310" y="216" width="6" height="28" fill="#ffffff" />
              <rect x="296" y="227" width="34" height="6" fill="#ffffff" />
            </g>
            <g>
              <rect x="234" y="224" width="28" height="22" rx="3" fill="#16a34a" />
              <rect x="245" y="224" width="6" height="22" fill="#fde68a" />
              <rect x="234" y="232" width="28" height="5" fill="#fde68a" />
            </g>
          </svg>
        </>
      )}

      {decorationLevel === 'rich' && theme === 'autumn' && (
        <>
          <svg className="hidden md:block absolute top-14 right-0 w-60 h-60 opacity-50 anim-sway" viewBox="0 0 240 240">
            <path
              d="M245,20 Q160,55 95,135 M195,10 Q145,55 125,95 M160,55 Q190,105 175,145"
              stroke="#8c421e"
              strokeWidth="3.2"
              fill="none"
              strokeLinecap="round"
            />
            <ellipse cx="122" cy="96" rx="15" ry="9" transform="rotate(-35 122 96)" fill="#d97706" />
            <ellipse cx="95" cy="136" rx="17" ry="10" transform="rotate(20 95 136)" fill="#b84a1e" />
            <ellipse cx="174" cy="146" rx="14" ry="8" transform="rotate(-55 174 146)" fill="#ea580c" />
            <ellipse cx="152" cy="70" rx="12" ry="7" transform="rotate(40 152 70)" fill="#f59e0b" />
          </svg>
          <svg className="hidden sm:block absolute bottom-0 right-0 w-80 h-60 opacity-85" viewBox="0 0 320 240">
            <path d="M0,240 Q80,175 170,204 T320,182 L320,240 Z" fill="#d97706" opacity="0.4" />
            <path d="M40,240 Q130,192 220,214 T320,198 L320,240 Z" fill="#b84a1e" opacity="0.45" />
            {/* Autumn Maple Tree */}
            <path d="M242,226 Q246,162 240,120" stroke="#7c2d12" strokeWidth="14" strokeLinecap="round" fill="none" />
            <circle cx="238" cy="96" r="44" fill="#d97706" opacity="0.92" />
            <circle cx="204" cy="116" r="32" fill="#b84a1e" opacity="0.9" />
            <circle cx="272" cy="114" r="30" fill="#f59e0b" opacity="0.9" />
            <circle cx="238" cy="72" r="26" fill="#ea580c" opacity="0.86" />
            {/* Cozy Autumn Lantern */}
            <rect x="148" y="160" width="32" height="44" rx="8" fill="#fef3c7" stroke="#9a3412" strokeWidth="3" />
            <circle cx="164" cy="182" r="9" fill="#f59e0b" className="anim-twinkle" />
            <path d="M142,160 L186,160 L176,148 L152,148 Z" fill="#7c2d12" />
            <rect x="144" y="202" width="40" height="7" rx="3" fill="#7c2d12" />
          </svg>
        </>
      )}

      {decorationLevel === 'rich' && theme === 'sakura' && (
        <>
          <svg className="hidden md:block absolute top-14 left-0 w-64 h-56 opacity-65 anim-sway" viewBox="0 0 260 220">
            <path
              d="M-5,25 Q85,48 168,108 M75,42 Q115,18 148,25 M112,68 Q138,105 124,132"
              stroke="#7c3f4e"
              strokeWidth="3.5"
              fill="none"
              strokeLinecap="round"
            />
            {[
              [148, 25, 11],
              [168, 108, 13],
              [124, 132, 10],
              [95, 58, 9],
              [55, 38, 11],
              [136, 78, 8],
            ].map(([cx, cy, r], i) => (
              <g key={i}>
                <circle cx={cx} cy={cy} r={r} fill="#f9a8d4" opacity="0.9" />
                <circle cx={cx} cy={cy} r={r * 0.35} fill="#be185d" opacity="0.55" />
              </g>
            ))}
          </svg>
          <svg className="hidden sm:block absolute bottom-0 right-0 w-80 h-60 opacity-80" viewBox="0 0 320 240">
            <path d="M0,240 Q95,180 205,212 T320,186 L320,240 Z" fill="#fbcfe8" opacity="0.72" />
            {/* Blooming Sakura Tree */}
            <path d="M254,230 Q246,160 264,108 M250,154 Q216,132 192,126" stroke="#7c3f4e" strokeWidth="11" strokeLinecap="round" fill="none" />
            <circle cx="256" cy="96" r="46" fill="#f9a8d4" opacity="0.9" />
            <circle cx="212" cy="122" r="34" fill="#fbcfe8" opacity="0.92" />
            <circle cx="288" cy="118" r="30" fill="#f472b6" opacity="0.82" />
            <circle cx="242" cy="70" r="24" fill="#fce7f3" opacity="0.88" />
            {/* Japanese stone lantern silhouette */}
            <rect x="148" y="178" width="28" height="32" rx="3" fill="#be185d" opacity="0.28" />
            <rect x="152" y="152" width="20" height="24" rx="4" fill="#fef08a" stroke="#9d174d" strokeWidth="1.5" opacity="0.82" />
            <polygon points="138,154 162,136 186,154" fill="#9d174d" opacity="0.52" />
          </svg>
        </>
      )}

      {decorationLevel === 'rich' && theme === 'forest' && (
        <>
          <svg className="hidden md:block absolute bottom-0 left-0 w-64 h-64 opacity-35" viewBox="0 0 260 260">
            <path d="M-10,270 Q35,160 110,95" stroke="#1f7a53" strokeWidth="4" fill="none" />
            <ellipse cx="42" cy="180" rx="28" ry="12" transform="rotate(-40 42 180)" fill="#1f7a53" />
            <ellipse cx="75" cy="145" rx="26" ry="11" transform="rotate(-50 75 145)" fill="#059669" />
            <ellipse cx="52" cy="215" rx="30" ry="12" transform="rotate(15 52 215)" fill="#1f7a53" />
            <ellipse cx="88" cy="182" rx="28" ry="11" transform="rotate(10 88 182)" fill="#10b981" />
          </svg>
          <svg className="hidden sm:block absolute bottom-0 right-0 w-80 h-60 opacity-55" viewBox="0 0 320 240">
            {/* Layered forest pine trees */}
            <polygon points="248,66 196,154 300,154" fill="#166534" />
            <polygon points="248,108 184,200 312,200" fill="#15803d" />
            <rect x="241" y="198" width="14" height="42" fill="#14532d" />
            <polygon points="184,116 146,184 222,184" fill="#1f7a53" />
            <polygon points="184,148 136,220 232,220" fill="#14532d" />
            <circle cx="164" cy="110" r="4.5" fill="#fde047" className="anim-twinkle" />
            <circle cx="206" cy="96" r="3.5" fill="#bef264" className="anim-twinkle" />
            <circle cx="290" cy="138" r="3.5" fill="#fde047" className="anim-twinkle" />
          </svg>
        </>
      )}

      {decorationLevel === 'rich' && theme === 'midnight' && (
        <>
          <svg className="hidden md:block absolute top-20 right-12 w-40 h-40 opacity-85" viewBox="0 0 160 160">
            <defs>
              <radialGradient id="moonGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="rgba(253,230,138,0.45)" />
                <stop offset="100%" stopColor="rgba(253,230,138,0)" />
              </radialGradient>
            </defs>
            <circle cx="80" cy="80" r="68" fill="url(#moonGlow)" />
            <path d="M92,38 A40,40 0 1,0 120,104 A32,32 0 1,1 92,38 Z" fill="#fef3c7" />
            <polyline points="16,42 42,26 60,46" fill="none" stroke="rgba(147,197,253,0.45)" strokeWidth="1" />
            <circle cx="16" cy="42" r="2.2" fill="#dbeafe" />
            <circle cx="42" cy="26" r="2.5" fill="#fde68a" />
            <circle cx="60" cy="46" r="1.8" fill="#dbeafe" />
          </svg>
          <svg className="absolute bottom-0 inset-x-0 w-full h-44 opacity-60" viewBox="0 0 1440 170" preserveAspectRatio="none">
            <path d="M0,170 L0,118 Q180,52 360,104 T720,84 T1080,112 T1440,76 L1440,170 Z" fill="#0f172a" />
            <path d="M0,170 L0,134 Q240,90 480,126 T960,110 T1440,124 L1440,170 Z" fill="#1e293b" />
            {/* Silhouette pine trees along the ridge */}
            {[80, 128, 1260, 1308, 1362].map((x, idx) => (
              <g key={x} transform={`translate(${x}, ${idx % 2 === 0 ? 78 : 96})`}>
                <polygon points="18,0 0,34 36,34" fill="#0b1326" />
                <polygon points="18,18 -6,58 42,58" fill="#0b1326" />
              </g>
            ))}
          </svg>
        </>
      )}

      {decorationLevel === 'rich' && theme === 'ocean' && (
        <>
          <svg className="hidden sm:block absolute bottom-0 right-0 w-64 h-64 opacity-70" viewBox="0 0 260 260">
            {/* Coastal Palm Tree */}
            <path d="M210,256 Q204,166 176,92" stroke="#78350f" strokeWidth="14" strokeLinecap="round" fill="none" />
            <path d="M176,92 Q128,74 88,108" stroke="#0d7a8a" strokeWidth="10" strokeLinecap="round" fill="none" />
            <path d="M176,92 Q132,48 98,52" stroke="#14b8a6" strokeWidth="10" strokeLinecap="round" fill="none" />
            <path d="M176,92 Q216,44 252,74" stroke="#0d7a8a" strokeWidth="10" strokeLinecap="round" fill="none" />
            <path d="M176,92 Q226,96 254,132" stroke="#0f766e" strokeWidth="9" strokeLinecap="round" fill="none" />
            <circle cx="176" cy="100" r="6" fill="#7c2d12" />
            <circle cx="166" cy="104" r="5.5" fill="#92400e" />
          </svg>
          <svg
            className="absolute bottom-0 left-0 w-[108%] h-32 opacity-55 anim-wave"
            viewBox="0 0 1440 130"
            preserveAspectRatio="none"
          >
            <path
              d="M0,62 C240,18 480,106 720,62 C960,18 1200,106 1440,62 L1440,130 L0,130 Z"
              fill="#22d3ee"
              opacity="0.34"
            />
            <path
              d="M0,88 C320,46 640,122 960,78 C1180,50 1320,96 1440,86 L1440,130 L0,130 Z"
              fill="#0d7a8a"
              opacity="0.28"
            />
          </svg>
        </>
      )}

      {decorationLevel === 'rich' && theme === 'lantern' && (
        <>
          <svg
            className="absolute top-0 left-0 w-full h-24 opacity-85"
            viewBox="0 0 1440 96"
            preserveAspectRatio="none"
          >
            <path
              d="M0,10 Q240,56 480,14 T960,14 T1440,12"
              fill="none"
              stroke="rgba(251,191,36,0.48)"
              strokeWidth="1.8"
            />
            {[120, 240, 360, 600, 720, 840, 1080, 1200, 1320].map((cx, idx) => (
              <g key={cx} className="anim-twinkle" style={{ animationDelay: `${idx * 0.3}s` }}>
                <rect
                  x={cx - 8}
                  y={idx % 3 === 1 ? 33 : 22}
                  width="16"
                  height="21"
                  rx="5"
                  fill={idx % 2 === 0 ? '#f59e0b' : '#fb923c'}
                  opacity="0.9"
                />
                <circle cx={cx} cy={(idx % 3 === 1 ? 33 : 22) + 13} r="3.2" fill="#fef3c7" />
              </g>
            ))}
          </svg>
          <svg className="hidden sm:block absolute bottom-0 right-0 w-80 h-56 opacity-75" viewBox="0 0 320 220">
            <path d="M0,220 Q100,164 210,194 T320,168 L320,220 Z" fill="#451a03" opacity="0.58" />
            {/* Warm silhouette tree with hanging lanterns */}
            <path d="M256,214 Q248,150 264,102 M254,148 Q210,122 178,128" stroke="#2e1021" strokeWidth="11" strokeLinecap="round" fill="none" />
            <circle cx="256" cy="96" r="42" fill="#3b152b" opacity="0.88" />
            <circle cx="212" cy="118" r="30" fill="#2e1021" opacity="0.85" />
            <rect x="190" y="132" width="12" height="17" rx="4" fill="#fbbf24" className="anim-twinkle" />
            <rect x="234" y="128" width="12" height="17" rx="4" fill="#fb923c" className="anim-twinkle" />
            <circle cx="152" cy="186" r="6" fill="#fef08a" className="anim-twinkle" />
            <circle cx="222" cy="182" r="8" fill="#fb923c" className="anim-twinkle" />
            <ellipse cx="222" cy="198" rx="18" ry="3" fill="#fbbf24" opacity="0.45" />
          </svg>
        </>
      )}

      {/* Animated particles canvas */}
      {decorationLevel !== 'off' && (
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      )}
    </div>
  );
}
