import { useState, type MouseEvent } from 'react';
import { playThemeChime } from '../lib/themeSound';
import type { DecorationLevel, ThemeId } from '../types';
import { triggerThemeBurst } from './ThemeEffects';

interface DecorationProps {
  theme: ThemeId;
  level: DecorationLevel;
}

/**
 * Cute seasonal topper perched playfully on top-left of brand title or hero heading.
 * - snow: Red Christmas Santa hat with fluffy white trim & pom-pom
 * - autumn: Golden-russet maple leaf crown
 * - sakura: Soft blooming cherry blossom hairpin
 * - forest: Fresh twin green leaf sprout with dew drop
 * - midnight: Starry wizard / crescent cap in indigo & gold
 * - ocean: Pearl seashell & turquoise starfish clip
 * - lantern: Mini glowing red-gold festival lantern charm
 */
export function TitleHat({
  theme,
  level,
  size = 'md',
}: DecorationProps & { size?: 'sm' | 'md' | 'lg' }) {
  if (level === 'off') return null;

  const posClass =
    size === 'sm'
      ? '-top-3 -left-2.5 h-6 w-6 -rotate-12'
      : size === 'lg'
        ? '-top-6 -left-4 h-11 w-11 -rotate-12'
        : '-top-4 -left-3 h-7 w-7 -rotate-12';

  return (
    <span
      className={`pointer-events-none absolute z-20 select-none anim-sway ${posClass}`}
      aria-hidden="true"
    >
      {theme === 'snow' && (
        <svg viewBox="0 0 64 64" className="h-full w-full drop-shadow-sm">
          {/* Santa Hat Body */}
          <path
            d="M12 44 C14 22, 30 8, 52 18 C46 22, 46 30, 50 38 L52 44 Z"
            fill="#dc2626"
            stroke="#991b1b"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Subtle shade fold */}
          <path d="M26 20 C34 16, 44 18, 49 24" stroke="#ef4444" strokeWidth="2.5" fill="none" strokeLinecap="round" opacity="0.65" />
          {/* Fluffy white brim */}
          <rect x="6" y="40" width="50" height="12" rx="6" fill="#ffffff" stroke="#dbeafe" strokeWidth="1.8" />
          <circle cx="14" cy="46" r="4.5" fill="#f8fafc" />
          <circle cx="24" cy="45" r="5" fill="#ffffff" />
          <circle cx="36" cy="45" r="5" fill="#ffffff" />
          <circle cx="48" cy="46" r="4.5" fill="#f8fafc" />
          {/* Pom-pom */}
          <circle cx="53" cy="20" r="6.5" fill="#ffffff" stroke="#dbeafe" strokeWidth="1.5" />
          <circle cx="51" cy="18" r="2" fill="#e0f2fe" opacity="0.8" />
        </svg>
      )}

      {theme === 'autumn' && (
        <svg viewBox="0 0 64 64" className="h-full w-full drop-shadow-sm">
          <path
            d="M32 6 L37 22 L54 16 L44 30 L58 38 L41 41 L44 54 L32 45 L20 54 L23 41 L6 38 L20 30 L10 16 L27 22 Z"
            fill="#d97706"
            stroke="#9a3412"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M32 16 L32 48" stroke="#fef3c7" strokeWidth="2" strokeLinecap="round" />
          <circle cx="20" cy="40" r="3" fill="#f59e0b" />
          <circle cx="44" cy="36" r="3" fill="#ea580c" />
        </svg>
      )}

      {theme === 'sakura' && (
        <svg viewBox="0 0 64 64" className="h-full w-full drop-shadow-sm">
          {[0, 72, 144, 216, 288].map((deg) => (
            <g key={deg} transform={`rotate(${deg} 32 32)`}>
              <path
                d="M32 32 C22 20, 22 6, 30 9 L32 14 L34 9 C42 6, 42 20, 32 32 Z"
                fill="#f9a8d4"
                stroke="#db2777"
                strokeWidth="1.5"
              />
            </g>
          ))}
          <circle cx="32" cy="32" r="6" fill="#fef08a" stroke="#f59e0b" strokeWidth="1.5" />
          <circle cx="32" cy="32" r="2.2" fill="#be185d" />
        </svg>
      )}

      {theme === 'forest' && (
        <svg viewBox="0 0 64 64" className="h-full w-full drop-shadow-sm">
          <path d="M32 54 Q30 34 32 24" stroke="#166534" strokeWidth="3.5" strokeLinecap="round" fill="none" />
          <path d="M32 30 C16 28, 10 14, 18 10 C28 10, 32 20, 32 30 Z" fill="#22c55e" stroke="#15803d" strokeWidth="1.8" />
          <path d="M32 28 C48 24, 54 12, 46 8 C36 8, 32 18, 32 28 Z" fill="#10b981" stroke="#047857" strokeWidth="1.8" />
          <circle cx="44" cy="14" r="3.5" fill="#bae6fd" opacity="0.9" />
        </svg>
      )}

      {theme === 'midnight' && (
        <svg viewBox="0 0 64 64" className="h-full w-full drop-shadow-sm">
          <path d="M12 46 L30 8 L50 46 Z" fill="#1e3a8a" stroke="#e5b84b" strokeWidth="2" strokeLinejoin="round" />
          <ellipse cx="31" cy="46" rx="23" ry="7" fill="#172554" stroke="#e5b84b" strokeWidth="2" />
          <path d="M19 37 Q31 41 43 37" stroke="#f59e0b" strokeWidth="3.5" fill="none" />
          <polygon points="31,20 33,25 38,25 34,28 35.5,33 31,30 26.5,33 28,28 24,25 29,25" fill="#fde68a" />
          <circle cx="30" cy="8" r="3.5" fill="#fde68a" />
        </svg>
      )}

      {theme === 'ocean' && (
        <svg viewBox="0 0 64 64" className="h-full w-full drop-shadow-sm">
          <path
            d="M32 10 L38 24 L54 26 L42 36 L46 52 L32 43 L18 52 L22 36 L10 26 L26 24 Z"
            fill="#fb923c"
            stroke="#c2410c"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="32" cy="31" r="4.5" fill="#fef3c7" />
          <circle cx="32" cy="18" r="1.8" fill="#fed7aa" />
          <circle cx="20" cy="29" r="1.8" fill="#fed7aa" />
          <circle cx="44" cy="29" r="1.8" fill="#fed7aa" />
        </svg>
      )}

      {theme === 'lantern' && (
        <svg viewBox="0 0 64 64" className="h-full w-full drop-shadow-sm">
          <line x1="32" y1="2" x2="32" y2="12" stroke="#fbbf24" strokeWidth="2.5" />
          <rect x="20" y="12" width="24" height="5" rx="2" fill="#991b1b" stroke="#fbbf24" strokeWidth="1.5" />
          <ellipse cx="32" cy="33" rx="18" ry="16" fill="#dc2626" stroke="#fbbf24" strokeWidth="2" />
          <ellipse cx="32" cy="33" rx="9" ry="15" fill="none" stroke="#f59e0b" strokeWidth="1.6" />
          <circle cx="32" cy="33" r="6" fill="#fef08a" opacity="0.85" />
          <rect x="20" y="47" width="24" height="5" rx="2" fill="#991b1b" stroke="#fbbf24" strokeWidth="1.5" />
          <line x1="32" y1="52" x2="32" y2="62" stroke="#fbbf24" strokeWidth="3" strokeLinecap="round" />
        </svg>
      )}
    </span>
  );
}

/**
 * Decorative ribbon bows, holly, or seasonal accents wrapped neatly along card corners.
 */
export function CornerRibbons({
  theme,
  level,
  showBottom = false,
}: DecorationProps & { showBottom?: boolean }) {
  if (level !== 'rich') return null;

  const ribbonColors: Record<ThemeId, { main: string; shade: string; trim: string; leaf: string }> = {
    snow: { main: '#dc2626', shade: '#991b1b', trim: '#fef3c7', leaf: '#15803d' },
    autumn: { main: '#c2410c', shade: '#7c2d12', trim: '#fde68a', leaf: '#d97706' },
    sakura: { main: '#ec4899', shade: '#be185d', trim: '#fce7f3', leaf: '#f9a8d4' },
    forest: { main: '#15803d', shade: '#14532d', trim: '#d1fae5', leaf: '#34d399' },
    midnight: { main: '#1e40af', shade: '#1e3a8a', trim: '#fbbf24', leaf: '#60a5fa' },
    ocean: { main: '#0891b2', shade: '#155e75', trim: '#fef08a', leaf: '#67e8f9' },
    lantern: { main: '#b91c1c', shade: '#7f1d1d', trim: '#fbbf24', leaf: '#f59e0b' },
  };

  const c = ribbonColors[theme];

  return (
    <div className="pointer-events-none" aria-hidden="true">
      {/* Top-Right Ribbon Bow wrapping the corner */}
      <svg
        viewBox="0 0 110 110"
        className="pointer-events-none absolute -top-2 -right-2 z-20 h-20 w-20 drop-shadow-md"
      >
        {/* Diagonal corner wrap sash */}
        <path d="M18 0 L52 0 L110 58 L110 92 Z" fill={c.main} opacity="0.95" />
        <path d="M24 0 L30 0 L110 80 L110 86 Z" fill={c.trim} opacity="0.55" />
        <path d="M40 0 L44 0 L110 66 L110 70 Z" fill={c.trim} opacity="0.55" />
        {/* Holly / accent leaves behind bow */}
        {theme === 'snow' && (
          <g>
            <ellipse cx="56" cy="40" rx="13" ry="6" transform="rotate(-38 56 40)" fill={c.leaf} />
            <ellipse cx="78" cy="54" rx="13" ry="6" transform="rotate(28 78 54)" fill={c.leaf} />
            <circle cx="66" cy="45" r="3" fill="#ef4444" stroke="#7f1d1d" strokeWidth="0.8" />
          </g>
        )}
        {/* Cute Bow Loops */}
        <g transform="translate(69 41) rotate(45)">
          <path d="M-2 0 C-18 -14, -26 4, -4 6 Z" fill={c.main} stroke={c.shade} strokeWidth="1.5" />
          <path d="M2 0 C18 -14, 26 4, 4 6 Z" fill={c.main} stroke={c.shade} strokeWidth="1.5" />
          {/* Bow tails */}
          <path d="M-3 4 L-11 22 L-3 18 L1 22 L0 5 Z" fill={c.shade} />
          <path d="M3 4 L11 22 L3 18 L-1 22 L0 5 Z" fill={c.main} />
          {/* Center knot */}
          <circle cx="0" cy="2" r="5" fill={c.trim} stroke={c.shade} strokeWidth="1.5" />
        </g>
      </svg>

      {/* Top-Left delicate ribbon trim / holly / bell */}
      {theme === 'snow' ? (
        <svg
          viewBox="0 0 80 80"
          className="pointer-events-none absolute -top-2 -left-2 z-20 h-14 w-14 drop-shadow-sm"
        >
          <path d="M0 0 L52 0 Q20 20 0 52 Z" fill={c.main} opacity="0.9" />
          <circle cx="14" cy="14" r="4" fill="#fbbf24" stroke="#92400e" strokeWidth="1" />
          <circle cx="22" cy="10" r="3" fill="#ffffff" />
          <circle cx="10" cy="22" r="3" fill="#ffffff" />
        </svg>
      ) : (
        <svg
          viewBox="0 0 80 80"
          className="pointer-events-none absolute -top-1.5 -left-1.5 z-20 h-12 w-12 opacity-90"
        >
          <path
            d="M4 44 L4 8 Q4 4 8 4 L44 4"
            fill="none"
            stroke={c.trim}
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <circle cx="8" cy="8" r="5" fill={c.main} stroke={c.trim} strokeWidth="1.5" />
        </svg>
      )}

      {/* Optional Bottom-Left Ribbon Knot / Gold Filigree */}
      {showBottom && (
        <svg
          viewBox="0 0 80 80"
          className="pointer-events-none absolute -bottom-1.5 -left-1.5 z-20 h-14 w-14 opacity-90"
        >
          <path d="M0 80 L0 32 Q22 58 48 80 Z" fill={c.main} opacity="0.88" />
          <path d="M0 68 L12 80" stroke={c.trim} strokeWidth="2.5" opacity="0.7" />
          <circle cx="14" cy="66" r="3.5" fill={c.trim} />
        </svg>
      )}
    </div>
  );
}

/**
 * Festive horizontal frame strip placed along the top inner border of cards/banners.
 */
export function TopFrameGarland({ theme, level }: DecorationProps) {
  if (level === 'off') return null;

  if (theme === 'snow') {
    return (
      <div
        className="pointer-events-none absolute inset-x-0 top-0 z-10 h-2 rounded-t-2xl"
        aria-hidden="true"
        style={{
          background:
            'repeating-linear-gradient(45deg, #dc2626 0 12px, #ffffff 12px 24px, #15803d 24px 36px, #ffffff 36px 48px)',
        }}
      />
    );
  }

  if (theme === 'lantern') {
    return (
      <div
        className="pointer-events-none absolute inset-x-0 top-0 z-10 h-2 rounded-t-2xl"
        aria-hidden="true"
        style={{
          background:
            'repeating-linear-gradient(90deg, #b91c1c 0 20px, #fbbf24 20px 30px, #92400e 30px 44px, #fbbf24 44px 54px)',
        }}
      />
    );
  }

  const gradientMap: Record<Exclude<ThemeId, 'snow' | 'lantern'>, string> = {
    autumn: 'linear-gradient(90deg, #9a3412 0%, #d97706 35%, #f59e0b 65%, #b84a1e 100%)',
    sakura: 'linear-gradient(90deg, #fbcfe8 0%, #f472b6 40%, #ec4899 70%, #fbcfe8 100%)',
    forest: 'linear-gradient(90deg, #14532d 0%, #16a34a 45%, #34d399 75%, #15803d 100%)',
    midnight: 'linear-gradient(90deg, #1e3a8a 0%, #fbbf24 38%, #60a5fa 68%, #1e3a8a 100%)',
    ocean: 'linear-gradient(90deg, #0e7490 0%, #22d3ee 45%, #67e8f9 75%, #0891b2 100%)',
  };

  return (
    <div
      className="pointer-events-none absolute inset-x-0 top-0 z-10 h-1.5 rounded-t-2xl"
      aria-hidden="true"
      style={{ background: gradientMap[theme] }}
    />
  );
}

export const THEME_BURST_LABELS: Record<ThemeId, string> = {
  snow: 'เขย่าหิมะ',
  autumn: 'พัดใบไม้',
  sakura: 'โปรยซากุระ',
  forest: 'ฝนโปรยสดชื่น',
  midnight: 'ปล่อยดาวตก',
  ocean: 'เป่าฟองคลื่น',
  lantern: 'ปล่อยโคมลอย',
};

const MASCOT_GREETINGS: Record<ThemeId, string[]> = {
  snow: ['หิมะตกนุ่มฟู! มีอะไรให้ช่วยซ่อมไหมคะ', 'สุขสันต์ฤดูหนาว แจ้งซ่อมได้ตลอดเลยนะ', 'คลิกอีกทีเพื่อให้หิมะโปรยแรงขึ้น!'],
  autumn: ['ลมฤดูใบไม้ร่วงพัดแล้ว แจ้งซ่อมได้เลย', 'ใบเมเปิ้ลปลิวสวยมาก พร้อมรับแจ้งซ่อมค่ะ', 'ถ้าอุปกรณ์มีปัญหา บอกเราได้เสมอนะ'],
  sakura: ['ซากุระบานสะพรั่ง ส่งใบแจ้งซ่อมง่ายนิดเดียว', 'ขอให้วันนี้สดใสเหมือนกลีบซากุระนะ', 'คลิกปล่อยกลีบซากุระเล่นได้เลย!'],
  forest: ['อากาศหลังฝนสดชื่น พร้อมดูแลทุกงานซ่อม', 'พบไฟเสียหรือน้ำรั่ว แจ้งไว้ได้ทันทีค่ะ', 'สูดอากาศลึกๆ แล้วแจ้งซ่อมในไม่กี่คลิก'],
  midnight: ['ดึกแค่ไหนก็ฝากใบแจ้งซ่อมไว้ได้เลย', 'ขอให้ดวงดาวคุ้มครองทุกอุปกรณ์นะ', 'คลิกเพื่อให้ดาวระยิบกระจายทั่วจอ!'],
  ocean: ['ลมทะเลเย็นสบาย พร้อมเคลียร์งานซ่อมให้ไว', 'ฟองคลื่นลอยฟุ้ง แจ้งซ่อมได้ง่ายสุดๆ', 'คลิกสร้างฟองคลื่นได้เลยค่ะ'],
  lantern: ['โคมลอยสว่างไสว ขอให้ซ่อมเสร็จไวดั่งใจ', 'ส่งคำขอแจ้งซ่อมแล้วปล่อยโคมกันเลย!', 'คืนเทศกาลแสนอบอุ่น พร้อมให้บริการค่ะ'],
};

/**
 * Tiny swaying ornaments hanging cleanly under the top frame of hero cards.
 */
export function HangingCharms({ theme, level }: DecorationProps) {
  if (level !== 'rich') return null;

  const charmColors: Record<ThemeId, [string, string, string]> = {
    snow: ['#dc2626', '#fbbf24', '#16a34a'],
    autumn: ['#c2410c', '#d97706', '#eab308'],
    sakura: ['#f472b6', '#fbcfe8', '#ec4899'],
    forest: ['#16a34a', '#34d399', '#0ea5e9'],
    midnight: ['#fde68a', '#93c5fd', '#c4b5fd'],
    ocean: ['#22d3ee', '#fb923c', '#a5f3fc'],
    lantern: ['#dc2626', '#fbbf24', '#fb923c'],
  };

  const [c1, c2, c3] = charmColors[theme];

  return (
    <div
      className="pointer-events-none absolute top-1.5 left-10 right-24 z-10 flex items-start justify-around opacity-90"
      aria-hidden="true"
    >
      {[
        { color: c1, len: 22, delay: '0s' },
        { color: c2, len: 32, delay: '0.5s' },
        { color: c3, len: 20, delay: '1.0s' },
        { color: c2, len: 28, delay: '1.4s' },
        { color: c1, len: 24, delay: '0.8s' },
      ].map((item, idx) => (
        <div
          key={idx}
          className="hidden sm:flex flex-col items-center anim-charm"
          style={{ animationDelay: item.delay }}
        >
          <span className="w-px bg-white/60" style={{ height: `${item.len}px` }} />
          <svg viewBox="0 0 20 20" className="h-4 w-4 drop-shadow-sm">
            {theme === 'snow' && (
              <>
                <rect x="7" y="1" width="6" height="3" rx="1" fill="#fbbf24" />
                <circle cx="10" cy="11" r="6.5" fill={item.color} stroke="#ffffff" strokeWidth="1" />
                <circle cx="8" cy="9" r="1.6" fill="#ffffff" opacity="0.7" />
              </>
            )}
            {theme === 'midnight' && (
              <polygon
                points="10,2 12.2,7.2 18,7.6 13.6,11.2 15,17 10,13.8 5,17 6.4,11.2 2,7.6 7.8,7.2"
                fill={item.color}
              />
            )}
            {theme === 'lantern' && (
              <>
                <rect x="5" y="4" width="10" height="10" rx="4" fill={item.color} stroke="#fef3c7" strokeWidth="0.9" />
                <line x1="10" y1="14" x2="10" y2="19" stroke="#fbbf24" strokeWidth="1.6" />
              </>
            )}
            {theme !== 'snow' && theme !== 'midnight' && theme !== 'lantern' && (
              <>
                <circle cx="10" cy="10" r="5.5" fill={item.color} stroke="#ffffff" strokeWidth="1" opacity="0.92" />
                <circle cx="8.2" cy="8.2" r="1.5" fill="#ffffff" opacity="0.75" />
              </>
            )}
          </svg>
        </div>
      ))}
    </div>
  );
}

/**
 * Cute clickable seasonal corner mascot that bounces, plays a gentle chime,
 * fires a theme burst, and pops a cheerful Thai greeting tooltip.
 */
export function ThemeMascot({
  theme,
  level,
  soundEnabled,
}: DecorationProps & { soundEnabled: boolean }) {
  const [popping, setPopping] = useState(false);
  const [bubble, setBubble] = useState<string | null>(null);
  const [greetIndex, setGreetIndex] = useState(0);

  if (level === 'off') return null;

  const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    triggerThemeBurst({
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      count: 28,
    });
    playThemeChime(theme, soundEnabled);
    setPopping(false);
    window.requestAnimationFrame(() => setPopping(true));

    const lines = MASCOT_GREETINGS[theme];
    const msg = lines[greetIndex % lines.length];
    setGreetIndex((i) => i + 1);
    setBubble(msg);
    window.setTimeout(() => {
      setBubble((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  return (
    <div className="fixed bottom-4 left-4 z-30 flex items-end gap-2">
      <button
        type="button"
        onClick={handleClick}
        title="คลิกเพื่อเล่นเอฟเฟกต์ประจำธีม"
        aria-label="มาสคอตประจำธีม คลิกเพื่อปล่อยเอฟเฟกต์"
        className={`group flex h-14 w-14 items-center justify-center rounded-2xl shadow-lg backdrop-blur-md transition-transform hover:scale-105 cursor-pointer ${
          popping ? 'anim-pop' : 'anim-mascot'
        }`}
        onAnimationEnd={() => setPopping(false)}
        style={{
          background: 'var(--theme-surface)',
          border: '1.5px solid var(--theme-border-strong)',
        }}
      >
        <svg viewBox="0 0 64 64" className="h-11 w-11">
          {theme === 'snow' && (
            <>
              <circle cx="32" cy="43" r="14" fill="#ffffff" stroke="#bae6fd" strokeWidth="1.8" />
              <circle cx="32" cy="25" r="10.5" fill="#ffffff" stroke="#bae6fd" strokeWidth="1.8" />
              {/* Red Scarf */}
              <rect x="21" y="32" width="22" height="5" rx="2.5" fill="#dc2626" />
              <rect x="36" y="35" width="5" height="10" rx="2" fill="#dc2626" />
              {/* Santa Hat */}
              <path d="M23 19 C26 7, 38 6, 46 14 L42 19 Z" fill="#dc2626" />
              <rect x="20" y="16" width="24" height="5" rx="2.5" fill="#ffffff" stroke="#dbeafe" strokeWidth="1" />
              <circle cx="46" cy="14" r="3.5" fill="#ffffff" />
              {/* Face */}
              <circle cx="28" cy="24" r="1.6" fill="#0f2942" />
              <circle cx="36" cy="24" r="1.6" fill="#0f2942" />
              <polygon points="32,26 40,28 32,29.5" fill="#f97316" />
              <circle cx="32" cy="41" r="1.6" fill="#0f2942" />
              <circle cx="32" cy="47" r="1.6" fill="#0f2942" />
            </>
          )}
          {theme === 'autumn' && (
            <>
              <path d="M16 42 Q32 22 48 42 Q44 54 32 54 Q20 54 16 42 Z" fill="#b84a1e" />
              <path d="M14 28 Q32 10 50 28 Z" fill="#7c2d12" />
              <rect x="30" y="11" width="4" height="8" rx="2" fill="#78350f" />
              <circle cx="27" cy="38" r="2.2" fill="#fef3c7" />
              <circle cx="37" cy="38" r="2.2" fill="#fef3c7" />
              <path d="M28 44 Q32 48 36 44" stroke="#fef3c7" strokeWidth="2" fill="none" strokeLinecap="round" />
            </>
          )}
          {theme === 'sakura' && (
            <>
              <ellipse cx="24" cy="18" rx="5" ry="12" fill="#fbcfe8" stroke="#ec4899" strokeWidth="1.5" />
              <ellipse cx="40" cy="18" rx="5" ry="12" fill="#fbcfe8" stroke="#ec4899" strokeWidth="1.5" />
              <circle cx="32" cy="38" r="16" fill="#fff1f2" stroke="#f472b6" strokeWidth="1.8" />
              <circle cx="26" cy="36" r="2" fill="#3d1d2b" />
              <circle cx="38" cy="36" r="2" fill="#3d1d2b" />
              <circle cx="22" cy="41" r="3" fill="#f9a8d4" opacity="0.7" />
              <circle cx="42" cy="41" r="3" fill="#f9a8d4" opacity="0.7" />
              <path d="M29 41 Q32 44 35 41" stroke="#be185d" strokeWidth="1.8" fill="none" strokeLinecap="round" />
            </>
          )}
          {theme === 'forest' && (
            <>
              <path d="M32 10 Q52 34 46 46 Q40 56 32 56 Q24 56 18 46 Q12 34 32 10 Z" fill="#22c55e" stroke="#15803d" strokeWidth="1.8" />
              <circle cx="27" cy="36" r="2.2" fill="#14532d" />
              <circle cx="37" cy="36" r="2.2" fill="#14532d" />
              <path d="M28 43 Q32 47 36 43" stroke="#14532d" strokeWidth="2" fill="none" strokeLinecap="round" />
              <circle cx="40" cy="24" r="3" fill="#bae6fd" opacity="0.9" />
            </>
          )}
          {theme === 'midnight' && (
            <>
              <path d="M38 14 A20 20 0 1 0 50 42 A15 15 0 1 1 38 14 Z" fill="#fde68a" stroke="#f59e0b" strokeWidth="1.5" />
              <circle cx="26" cy="33" r="2" fill="#1e293b" />
              <path d="M24 40 Q28 43 32 39" stroke="#1e293b" strokeWidth="1.8" fill="none" strokeLinecap="round" />
              <polygon points="48,18 50,22 54,22 51,25 52,29 48,27 44,29 45,25 42,22 46,22" fill="#93c5fd" />
            </>
          )}
          {theme === 'ocean' && (
            <>
              <path
                d="M32 10 L38 24 L54 26 L42 36 L46 52 L32 43 L18 52 L22 36 L10 26 L26 24 Z"
                fill="#fb923c"
                stroke="#c2410c"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <circle cx="28" cy="31" r="2" fill="#431407" />
              <circle cx="36" cy="31" r="2" fill="#431407" />
              <path d="M29 36 Q32 39 35 36" stroke="#431407" strokeWidth="1.8" fill="none" strokeLinecap="round" />
            </>
          )}
          {theme === 'lantern' && (
            <>
              <rect x="23" y="10" width="18" height="4" rx="2" fill="#fbbf24" />
              <ellipse cx="32" cy="32" rx="18" ry="17" fill="#ef4444" stroke="#fbbf24" strokeWidth="2" />
              <ellipse cx="32" cy="32" rx="10" ry="16" fill="#f97316" opacity="0.65" />
              <circle cx="27" cy="30" r="2" fill="#fef08a" />
              <circle cx="37" cy="30" r="2" fill="#fef08a" />
              <path d="M28 36 Q32 40 36 36" stroke="#fef08a" strokeWidth="2" fill="none" strokeLinecap="round" />
              <line x1="32" y1="49" x2="32" y2="59" stroke="#fbbf24" strokeWidth="3" strokeLinecap="round" />
            </>
          )}
        </svg>
      </button>

      {bubble && (
        <div
          className="mb-2 max-w-[220px] rounded-xl px-3 py-2 text-xs font-medium shadow-lg"
          style={{
            background: 'var(--theme-surface-solid)',
            border: '1px solid var(--theme-border-strong)',
            color: 'var(--theme-text)',
          }}
        >
          {bubble}
        </div>
      )}
    </div>
  );
}

/**
 * Full-width festive pennant / garland strip hanging cleanly right beneath the top navbar.
 */
export function ViewportTopBunting({ theme, level }: DecorationProps) {
  if (level !== 'rich') return null;

  const palette: Record<ThemeId, string[]> = {
    snow: ['#dc2626', '#15803d', '#fbbf24', '#ffffff'],
    autumn: ['#b84a1e', '#d97706', '#f59e0b', '#9a3412'],
    sakura: ['#ec4899', '#f9a8d4', '#fbcfe8', '#fda4af'],
    forest: ['#15803d', '#22c55e', '#34d399', '#bbf7d0'],
    midnight: ['#1e3a8a', '#fbbf24', '#60a5fa', '#fde68a'],
    ocean: ['#0891b2', '#22d3ee', '#fb923c', '#a5f3fc'],
    lantern: ['#dc2626', '#f59e0b', '#fbbf24', '#991b1b'],
  };

  const cols = palette[theme];
  const flags = Array.from({ length: 18 }, (_, i) => i);

  return (
    <div
      className="pointer-events-none relative z-20 -mt-px w-full overflow-hidden h-9"
      aria-hidden="true"
    >
      <svg viewBox="0 0 1440 42" className="h-full w-full" preserveAspectRatio="none">
        <path
          d="M0,4 Q180,18 360,4 T720,4 T1080,4 T1440,4"
          fill="none"
          stroke={theme === 'snow' ? 'rgba(220,38,38,0.45)' : cols[0]}
          strokeWidth="1.8"
          opacity="0.7"
        />
        {flags.map((i) => {
          const x = i * 80 + 18;
          const color = cols[i % cols.length];
          const sag = i % 4 === 1 || i % 4 === 2 ? 11 : 7;
          if (theme === 'lantern') {
            return (
              <g key={i} className="anim-twinkle" style={{ animationDelay: `${i * 0.16}s` }}>
                <line x1={x + 14} y1={sag - 2} x2={x + 14} y2={sag + 4} stroke="#fbbf24" strokeWidth="1.2" />
                <rect x={x + 7} y={sag + 4} width="14" height="17" rx="5" fill={color} opacity="0.92" />
                <circle cx={x + 14} cy={sag + 13} r="3" fill="#fef08a" />
              </g>
            );
          }
          if (theme === 'snow' && i % 3 === 1) {
            return (
              <g key={i} className="anim-twinkle" style={{ animationDelay: `${i * 0.2}s` }}>
                <line x1={x + 16} y1={sag - 2} x2={x + 16} y2={sag + 7} stroke="#b91c1c" strokeWidth="1.2" />
                <circle cx={x + 16} cy={sag + 13} r="7" fill="#dc2626" stroke="#fde68a" strokeWidth="1.2" />
                <circle cx={x + 14} cy={sag + 11} r="2" fill="#ffffff" opacity="0.75" />
              </g>
            );
          }
          return (
            <polygon
              key={i}
              points={`${x},${sag} ${x + 32},${sag} ${x + 16},${sag + 22}`}
              fill={color}
              opacity="0.86"
              stroke="rgba(255,255,255,0.45)"
              strokeWidth="0.8"
            />
          );
        })}
      </svg>
    </div>
  );
}

/**
 * Compact decorative ribbon bow badge for KPI, sidebar, and dashboard cards.
 */
export function CardCornerBow({ theme, level }: DecorationProps) {
  if (level !== 'rich') return null;

  const map: Record<ThemeId, { bow: string; knot: string; dot: string }> = {
    snow: { bow: '#dc2626', knot: '#fde68a', dot: '#15803d' },
    autumn: { bow: '#c2410c', knot: '#fde68a', dot: '#d97706' },
    sakura: { bow: '#ec4899', knot: '#fce7f3', dot: '#f472b6' },
    forest: { bow: '#15803d', knot: '#bbf7d0', dot: '#22c55e' },
    midnight: { bow: '#1e40af', knot: '#fde68a', dot: '#60a5fa' },
    ocean: { bow: '#0891b2', knot: '#fef08a', dot: '#22d3ee' },
    lantern: { bow: '#b91c1c', knot: '#fbbf24', dot: '#f59e0b' },
  };

  const c = map[theme];

  return (
    <svg
      viewBox="0 0 40 40"
      className="pointer-events-none absolute -top-2 -right-2 z-20 h-8 w-8 drop-shadow-sm"
      aria-hidden="true"
    >
      {theme === 'snow' && (
        <>
          <ellipse cx="14" cy="24" rx="6" ry="3" transform="rotate(-35 14 24)" fill={c.dot} />
          <ellipse cx="26" cy="24" rx="6" ry="3" transform="rotate(35 26 24)" fill={c.dot} />
        </>
      )}
      <path d="M20 18 C10 8, 4 18, 17 21 Z" fill={c.bow} />
      <path d="M20 18 C30 8, 36 18, 23 21 Z" fill={c.bow} />
      <path d="M18 20 L14 31 L19 27 L20 21 Z" fill={c.bow} opacity="0.88" />
      <path d="M22 20 L26 31 L21 27 L20 21 Z" fill={c.bow} opacity="0.88" />
      <circle cx="20" cy="19" r="3.4" fill={c.knot} />
    </svg>
  );
}


