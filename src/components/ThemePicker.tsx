import { Check, Palette, Shuffle, Sparkles } from 'lucide-react';
import { APP_THEMES } from '../lib/themes';
import type { DecorationLevel, ThemeId } from '../types';
import { THEME_BURST_LABELS, TitleHat } from './ThemeDecorations';
import { triggerThemeBurst } from './ThemeEffects';

interface ThemePickerProps {
  theme: ThemeId;
  onSelectTheme: (id: ThemeId) => void;
  decorationLevel: DecorationLevel;
  onChangeDecorationLevel: (level: DecorationLevel) => void;
  compact?: boolean;
}

export function ThemePicker({
  theme,
  onSelectTheme,
  decorationLevel,
  onChangeDecorationLevel,
  compact = false,
}: ThemePickerProps) {
  if (compact) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        {APP_THEMES.map((t) => {
          const active = theme === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                onSelectTheme(t.id);
                triggerThemeBurst({ count: 24 });
              }}
              title={`${t.nameTh} (${t.nameEn})`}
              className="group inline-flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-all hover:-translate-y-0.5 cursor-pointer"
              style={{
                background: active ? 'var(--theme-accent)' : 'var(--theme-surface)',
                color: active ? 'var(--theme-accent-contrast)' : 'var(--theme-text)',
                border: `1px solid ${active ? 'var(--theme-accent)' : 'var(--theme-border-strong)'}`,
              }}
            >
              <span
                className="h-3 w-3 rounded-full shrink-0 border border-black/10"
                style={{ background: t.swatchAccent }}
              />
              <span>{t.nameTh}</span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-medium" style={{ color: 'var(--theme-text-muted)' }}>
            ปรับแต่งบรรยากาศ · เลือกได้ทั้ง 7 ธีม
          </p>
          <h2 className="relative mt-1 inline-block w-fit text-2xl font-bold tracking-tight">
            <TitleHat theme={theme} level={decorationLevel} size="md" />
            ธีมและของตกแต่งแอปพลิเคชัน
          </h2>
          <p className="mt-1 text-sm" style={{ color: 'var(--theme-text-muted)' }}>
            เปลี่ยนโทนสีและเอฟเฟกต์เคลื่อนไหวได้ทันที ระบบจะจดจำธีมที่คุณเลือกไว้ในเครื่องนี้
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const others = APP_THEMES.filter((t) => t.id !== theme);
              const pick = others[Math.floor(Math.random() * others.length)];
              if (pick) {
                onSelectTheme(pick.id);
                triggerThemeBurst({ count: 40 });
              }
            }}
            className="theme-btn-ghost inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold whitespace-nowrap cursor-pointer"
          >
            <Shuffle className="h-3.5 w-3.5" />
            <span>สุ่มธีม</span>
          </button>

          <button
            type="button"
            onClick={() => triggerThemeBurst({ count: 48 })}
            className="theme-btn-primary inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{THEME_BURST_LABELS[theme]}</span>
          </button>

          <div
            className="inline-flex items-center gap-1 rounded-lg p-1"
            style={{
              background: 'var(--theme-surface-alt)',
              border: '1px solid var(--theme-border)',
            }}
          >
            {(
              [
                { id: 'rich', label: 'จัดเต็ม' },
                { id: 'light', label: 'เบาๆ' },
                { id: 'off', label: 'ปิด' },
              ] as const
            ).map((opt) => {
              const active = decorationLevel === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeDecorationLevel(opt.id)}
                  className="rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                  style={{
                    background: active ? 'var(--theme-surface-solid)' : 'transparent',
                    color: active ? 'var(--theme-text)' : 'var(--theme-text-muted)',
                    boxShadow: active ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {APP_THEMES.map((t) => {
          const active = theme === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                onSelectTheme(t.id);
                triggerThemeBurst({ count: 32 });
              }}
              className="group theme-card-interactive flex flex-col overflow-hidden rounded-xl text-left cursor-pointer"
              style={{
                background: 'var(--theme-surface)',
                border: `1.5px solid ${active ? 'var(--theme-accent)' : 'var(--theme-border)'}`,
                boxShadow: active ? 'var(--theme-shadow)' : 'none',
              }}
            >
              {/* Theme Preview Artwork */}
              <div
                className="relative h-28 w-full overflow-hidden"
                style={{ background: t.swatchBg }}
              >
                {t.bannerImage ? (
                  <img
                    src={t.bannerImage}
                    alt={`ตัวอย่างธีม ${t.nameTh}`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <ThemePreviewIllustration themeId={t.id} accent={t.swatchAccent} secondary={t.swatchSecondary} />
                )}
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      t.id === 'midnight' || t.id === 'lantern'
                        ? 'linear-gradient(to top, rgba(0,0,0,0.52), transparent)'
                        : 'linear-gradient(to top, rgba(0,0,0,0.18), transparent)',
                  }}
                />
                {active && (
                  <span
                    className="absolute top-2.5 right-2.5 inline-flex h-7 w-7 items-center justify-center rounded-full shadow-md"
                    style={{
                      background: t.swatchAccent,
                      color: t.isDark ? '#111827' : '#ffffff',
                    }}
                  >
                    <Check className="h-4 w-4" />
                  </span>
                )}
                <div className="absolute bottom-2.5 left-3 flex items-center gap-1.5">
                  <span className="h-3.5 w-3.5 rounded-full border border-white/70" style={{ background: t.swatchAccent }} />
                  <span className="h-3.5 w-3.5 rounded-full border border-white/70" style={{ background: t.swatchSecondary }} />
                </div>
              </div>

              <div className="flex flex-1 flex-col p-4">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-sm font-semibold">{t.nameTh}</h3>
                  <span className="text-[11px]" style={{ color: 'var(--theme-text-muted)' }}>
                    {t.isDark ? 'โหมดมืด' : 'โหมดสว่าง'}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--theme-text-muted)' }}>
                  {t.subtitle}
                </p>
                <p className="mt-2.5 pt-2.5 text-[11px]" style={{ color: 'var(--theme-text-muted)', borderTop: '1px solid var(--theme-border)' }}>
                  {t.decorations}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      <div className="theme-card-flat flex items-center gap-3 rounded-xl p-4 text-xs" style={{ color: 'var(--theme-text-muted)' }}>
        <Palette className="h-4 w-4 shrink-0" style={{ color: 'var(--theme-accent)' }} />
        <span>
          ผู้ใช้ทุกคนสามารถเปลี่ยนธีมได้ตลอดเวลาจากเมนูด้านบนหรือหน้านี้ และสามารถเลือกลดหรือปิดเอฟเฟกต์เคลื่อนไหวได้ตามต้องการ
        </span>
      </div>
    </section>
  );
}

function ThemePreviewIllustration({
  themeId,
  accent,
  secondary,
}: {
  themeId: ThemeId;
  accent: string;
  secondary: string;
}) {
  return (
    <svg className="h-full w-full" viewBox="0 0 320 120" preserveAspectRatio="xMidYMid slice">
      {themeId === 'sakura' && (
        <>
          <path d="M-10,20 Q90,48 195,95 M110,48 Q165,24 220,30" stroke="#7c3f4e" strokeWidth="3" fill="none" />
          {[
            [65, 36, 10],
            [115, 52, 8],
            [190, 90, 11],
            [215, 30, 10],
            [260, 56, 7],
            [142, 84, 6],
            [278, 22, 6],
          ].map(([cx, cy, r], i) => (
            <circle key={i} cx={cx} cy={cy} r={r} fill={i % 2 === 0 ? secondary : '#fbcfe8'} opacity="0.9" />
          ))}
        </>
      )}
      {themeId === 'forest' && (
        <>
          <path d="M18,120 Q72,48 145,18" stroke={accent} strokeWidth="3" fill="none" opacity="0.6" />
          <ellipse cx="58" cy="72" rx="22" ry="9" transform="rotate(-40 58 72)" fill={accent} opacity="0.65" />
          <ellipse cx="96" cy="46" rx="20" ry="8" transform="rotate(-45 96 46)" fill="#059669" opacity="0.65" />
          <ellipse cx="78" cy="96" rx="22" ry="9" transform="rotate(14 78 96)" fill={secondary} opacity="0.55" />
          {[190, 225, 255, 285, 210, 265].map((x, i) => (
            <line
              key={i}
              x1={x}
              y1={12 + (i % 3) * 18}
              x2={x - 10}
              y2={42 + (i % 3) * 18}
              stroke={accent}
              strokeWidth="1.5"
              opacity="0.35"
            />
          ))}
        </>
      )}
      {themeId === 'midnight' && (
        <>
          <path d="M238,26 A22,22 0 1,0 256,64 A17,17 0 1,1 238,26 Z" fill="#fef3c7" />
          {[
            [40, 32, 2.2],
            [82, 58, 1.8],
            [128, 22, 2.5],
            [168, 76, 2],
            [196, 40, 1.6],
            [62, 88, 2.3],
            [278, 86, 2.1],
          ].map(([cx, cy, r], i) => (
            <circle key={i} cx={cx} cy={cy} r={r} fill={i % 2 === 0 ? accent : secondary} />
          ))}
          <line x1="88" y1="26" x2="146" y2="54" stroke="#fde68a" strokeWidth="1.6" opacity="0.65" />
        </>
      )}
      {themeId === 'ocean' && (
        <>
          <path d="M0,74 C80,44 160,104 240,70 C280,52 300,66 320,62 L320,120 L0,120 Z" fill={secondary} opacity="0.45" />
          <path d="M0,92 C90,66 180,118 320,86 L320,120 L0,120 Z" fill={accent} opacity="0.35" />
          {[
            [60, 40, 8],
            [125, 28, 5],
            [215, 48, 9],
            [268, 30, 6],
          ].map(([cx, cy, r], i) => (
            <circle key={i} cx={cx} cy={cy} r={r} fill="none" stroke="#ffffff" strokeWidth="1.5" opacity="0.85" />
          ))}
        </>
      )}
      {themeId === 'lantern' && (
        <>
          <path d="M0,12 Q160,42 320,14" stroke={accent} strokeWidth="1.5" fill="none" opacity="0.55" />
          {[
            [70, 66, 16],
            [155, 42, 20],
            [240, 74, 15],
            [116, 92, 11],
            [274, 34, 12],
          ].map(([cx, cy, s], i) => (
            <g key={i}>
              <circle cx={cx} cy={cy} r={s * 1.15} fill={secondary} opacity="0.24" />
              <rect x={cx - s * 0.42} y={cy - s * 0.55} width={s * 0.84} height={s * 1.08} rx="4" fill={i % 2 === 0 ? accent : secondary} />
              <circle cx={cx} cy={cy + s * 0.16} r={s * 0.18} fill="#fef3c7" />
            </g>
          ))}
        </>
      )}
    </svg>
  );
}
