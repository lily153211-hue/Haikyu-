import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, FileSpreadsheet, ShieldCheck, Shuffle, Sparkles, UserPlus, Volume2, VolumeX, Wrench } from 'lucide-react';
import { api } from '../lib/api';
import { APP_THEMES, getThemeMeta } from '../lib/themes';
import { playThemeChime } from '../lib/themeSound';
import type { AuthUser, DecorationLevel, ThemeId } from '../types';
import { GoogleSignInButton } from './GoogleSignInButton';
import { CornerRibbons, HangingCharms, THEME_BURST_LABELS, TitleHat, TopFrameGarland, ViewportTopBunting } from './ThemeDecorations';
import { triggerThemeBurst } from './ThemeEffects';
import { ThemePicker } from './ThemePicker';

type AuthMode = 'login' | 'register' | 'admin';

interface AuthScreenProps {
  theme: ThemeId;
  onSelectTheme: (id: ThemeId) => void;
  decorationLevel: DecorationLevel;
  onChangeDecorationLevel: (level: DecorationLevel) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  adminConfigured: boolean;
  adminUsernameHint: string;
  isGoogleSigningIn: boolean;
  googleNotice: string | null;
  onGoogleSignIn: () => void;
  onAuthSuccess: (user: AuthUser, sessionToken: string) => void;
  onAdminConfigured: () => void;
}

export function AuthScreen({
  theme,
  onSelectTheme,
  decorationLevel,
  onChangeDecorationLevel,
  soundEnabled,
  onToggleSound,
  adminConfigured,
  adminUsernameHint,
  isGoogleSigningIn,
  googleNotice,
  onGoogleSignIn,
  onAuthSuccess,
  onAdminConfigured,
}: AuthScreenProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Login / Admin fields
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [adminUser, setAdminUser] = useState(adminUsernameHint || 'Lily');
  const [adminPass, setAdminPass] = useState('');
  const [adminConfirmPass, setAdminConfirmPass] = useState('');

  // Register fields
  const [regUsername, setRegUsername] = useState('');
  const [regFullName, setRegFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regDept, setRegDept] = useState('');
  const [regPassword, setRegPassword] = useState('');

  const themeMeta = getThemeMeta(theme);
  const heroBanner = themeMeta.bannerImage || '/src/assets/images/hero_repair_hub_1797765394658.jpg';

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await api.login(username.trim(), password, false);
      onAuthSuccess(res.user, res.token);
    } catch (err: unknown) {
      const typed = err as Error & { needsAdminSetup?: boolean };
      if (typed.needsAdminSetup) {
        setAdminUser(username.trim() || adminUsernameHint || 'Lily');
        setAdminPass(password);
        setAdminConfirmPass(password);
        setMode('admin');
      }
      setError(typed.message || 'เข้าสู่ระบบไม่สำเร็จ');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await api.register({
        username: regUsername.trim(),
        fullName: regFullName.trim(),
        email: regEmail.trim(),
        phone: regPhone.trim(),
        department: regDept.trim(),
        password: regPassword,
      });
      onAuthSuccess(res.user, res.token);
    } catch (err: unknown) {
      setError((err as Error).message || 'สมัครสมาชิกไม่สำเร็จ');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (!adminConfigured) {
        if (adminPass !== adminConfirmPass) {
          setError('รหัสผ่านและยืนยันรหัสผ่านไม่ตรงกัน');
          setSubmitting(false);
          return;
        }
        const res = await api.setupAdmin(adminUser.trim() || 'Lily', adminPass);
        onAdminConfigured();
        onAuthSuccess(res.user, res.token);
      } else {
        const res = await api.login(adminUser.trim(), adminPass, true);
        onAuthSuccess(res.user, res.token);
      }
    } catch (err: unknown) {
      setError((err as Error).message || 'ไม่สามารถเข้าสู่ระบบผู้ดูแลได้');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative z-10 flex min-h-screen flex-col">
      {/* Top minimal bar */}
      <header className="theme-header sticky top-0 z-20 flex items-center justify-between gap-6 px-6 py-3.5">
        <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
          <span
            className="relative flex h-8 w-8 items-center justify-center rounded-lg"
            style={{ background: 'var(--theme-accent)', color: 'var(--theme-accent-contrast)' }}
          >
            <TitleHat theme={theme} level={decorationLevel} size="sm" />
            <Wrench className="h-4 w-4" />
          </span>
          <span className="relative text-lg font-bold tracking-tight">แจ้งซ่อมออนไลน์</span>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto">
          <button
            type="button"
            onClick={() => {
              triggerThemeBurst({ count: 42 });
              playThemeChime(theme, soundEnabled);
            }}
            className="theme-btn-primary inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{THEME_BURST_LABELS[theme]}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              const others = APP_THEMES.filter((t) => t.id !== theme);
              const pick = others[Math.floor(Math.random() * others.length)];
              if (pick) {
                onSelectTheme(pick.id);
                triggerThemeBurst({ count: 32 });
                playThemeChime(pick.id, soundEnabled);
              }
            }}
            className="theme-btn-ghost inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Shuffle className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">สุ่มธีม</span>
          </button>
          <button
            type="button"
            onClick={onToggleSound}
            title={soundEnabled ? 'ปิดเสียงกระดิ่ง' : 'เปิดเสียงกระดิ่ง'}
            aria-label={soundEnabled ? 'ปิดเสียงกระดิ่ง' : 'เปิดเสียงกระดิ่ง'}
            className="theme-btn-ghost inline-flex h-8 w-8 items-center justify-center rounded-lg shrink-0 cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={() =>
              onChangeDecorationLevel(
                decorationLevel === 'rich' ? 'light' : decorationLevel === 'light' ? 'off' : 'rich'
              )
            }
            className="theme-btn-ghost rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            ของตกแต่ง: {decorationLevel === 'rich' ? 'จัดเต็ม' : decorationLevel === 'light' ? 'เบาๆ' : 'ปิด'}
          </button>
        </div>
      </header>
      <ViewportTopBunting theme={theme} level={decorationLevel} />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center gap-8 px-4 py-8 md:px-8 lg:py-12">
        <div className="grid items-stretch gap-6 lg:grid-cols-12">
          {/* Left Hero / Feature Column */}
          <section className="theme-card relative flex flex-col justify-between rounded-2xl lg:col-span-7">
            <CornerRibbons theme={theme} level={decorationLevel} showBottom />
            <div className="relative min-h-[260px] flex-1 overflow-hidden rounded-t-2xl">
              <TopFrameGarland theme={theme} level={decorationLevel} />
              <HangingCharms theme={theme} level={decorationLevel} />
              <img
                src={heroBanner}
                alt="ศูนย์บริการแจ้งซ่อมออนไลน์"
                referrerPolicy="no-referrer"
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div
                className="absolute inset-0"
                style={{ background: 'var(--theme-hero-scrim)' }}
              />
              <div className="relative z-10 flex h-full flex-col justify-end p-6 text-white md:p-8">
                <p className="text-xs font-medium tracking-wide text-white/85">
                  ธีม{themeMeta.nameTh} ({themeMeta.nameEn})
                </p>
                <h1 className="relative mt-2 inline-block w-fit text-3xl font-bold leading-tight tracking-tight md:text-4xl">
                  <TitleHat theme={theme} level={decorationLevel} size="lg" />
                  แจ้งซ่อมออนไลน์
                </h1>
                <p className="mt-2 max-w-xl text-sm font-medium leading-relaxed text-white/95">
                  แจ้งซ่อม ติดตามสถานะ และซิงก์ Google Sheets ในที่เดียว
                </p>
                <p className="mt-1.5 max-w-xl text-xs leading-relaxed text-white/85">
                  ส่งคำขอแจ้งซ่อมอุปกรณ์ภายในอาคาร ตรวจสอบความคืบหน้าแบบโปร่งใส จัดการงานผ่านหลังบ้านผู้ดูแลระบบ พร้อมสลับธีมและของตกแต่งเคลื่อนไหวได้ทั้ง 7 แบบ
                </p>
              </div>
            </div>

            <div className="grid divide-y sm:grid-cols-3 sm:divide-x sm:divide-y-0" style={{ borderColor: 'var(--theme-border)' }}>
              <div className="p-4">
                <p className="text-xs font-medium" style={{ color: 'var(--theme-text-muted)' }}>
                  01 · Google Sheets
                </p>
                <p className="mt-1 text-sm font-semibold">สร้างและซิงก์สเปรดชีตจริง</p>
                <p className="mt-0.5 text-xs" style={{ color: 'var(--theme-text-muted)' }}>
                  บันทึกและนำเข้าข้อมูลแจ้งซ่อมโดยขออนุญาตจากผู้ใช้
                </p>
              </div>
              <div className="p-4" style={{ borderColor: 'var(--theme-border)' }}>
                <p className="text-xs font-medium" style={{ color: 'var(--theme-text-muted)' }}>
                  02 · ระบบสมาชิกและแอดมิน
                </p>
                <p className="mt-1 text-sm font-semibold">สมัคร ล็อกอิน จัดการครบ</p>
                <p className="mt-0.5 text-xs" style={{ color: 'var(--theme-text-muted)' }}>
                  มอบหมายช่าง อัปเดตสถานะ และส่งออกรายงาน CSV
                </p>
              </div>
              <div className="p-4" style={{ borderColor: 'var(--theme-border)' }}>
                <p className="text-xs font-medium" style={{ color: 'var(--theme-text-muted)' }}>
                  03 · 7 ธีมตกแต่ง
                </p>
                <p className="mt-1 text-sm font-semibold">เลือกบรรยากาศได้เอง</p>
                <p className="mt-0.5 text-xs" style={{ color: 'var(--theme-text-muted)' }}>
                  หิมะตก ใบไม้ร่วง ซากุระ ป่าฝน ราตรี ทะเล โคมลอย
                </p>
              </div>
            </div>
          </section>

          {/* Right Auth Column */}
          <section className="theme-card relative flex flex-col rounded-2xl p-6 lg:col-span-5">
            <CornerRibbons theme={theme} level={decorationLevel} />
            <TopFrameGarland theme={theme} level={decorationLevel} />
            <div className="flex items-start gap-3">
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                style={{ background: 'var(--theme-accent-soft)', color: 'var(--theme-accent)' }}
              >
                <FileSpreadsheet className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold tracking-tight">เข้าสู่ระบบใช้งาน</h2>
                <p className="mt-0.5 text-xs leading-relaxed" style={{ color: 'var(--theme-text-muted)' }}>
                  เชื่อมต่อด้วย Google เพื่อเปิดใช้งานการสร้าง อ่าน และอัปเดตไฟล์ Google Sheets ได้ทันที
                </p>
              </div>
            </div>

            <div className="mt-5">
              <GoogleSignInButton
                onClick={onGoogleSignIn}
                disabled={isGoogleSigningIn || submitting}
                label={isGoogleSigningIn ? 'กำลังเชื่อมต่อ Google...' : 'Sign in with Google'}
              />
              {googleNotice && (
                <p className="mt-2 rounded-lg bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
                  {googleNotice}
                </p>
              )}
            </div>

            <div className="my-5 flex items-center gap-3 text-xs" style={{ color: 'var(--theme-text-muted)' }}>
              <span className="h-px flex-1" style={{ background: 'var(--theme-border-strong)' }} />
              <span>หรือใช้งานด้วยบัญชีในระบบ</span>
              <span className="h-px flex-1" style={{ background: 'var(--theme-border-strong)' }} />
            </div>

            {/* Segmented Mode Tabs */}
            <div
              className="grid grid-cols-3 gap-1 rounded-lg p-1"
              style={{ background: 'var(--theme-surface-alt)', border: '1px solid var(--theme-border)' }}
            >
              {(
                [
                  { id: 'login', label: 'เข้าสู่ระบบ' },
                  { id: 'register', label: 'สมัครสมาชิก' },
                  { id: 'admin', label: 'แอดมิน' },
                ] as const
              ).map((tab) => {
                const active = mode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setMode(tab.id);
                      setError(null);
                    }}
                    className="rounded-md px-2 py-2 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer"
                    style={{
                      background: active ? 'var(--theme-surface-solid)' : 'transparent',
                      color: active ? 'var(--theme-text)' : 'var(--theme-text-muted)',
                      boxShadow: active ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
                    }}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {error && (
              <div className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-300">
                {error}
              </div>
            )}

            {/* Login Form */}
            {mode === 'login' && (
              <form onSubmit={handleLogin} className="mt-4 flex flex-1 flex-col gap-3.5">
                <div>
                  <label className="mb-1 block text-xs font-medium">ชื่อผู้ใช้ หรือ อีเมล</label>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="กรอกชื่อผู้ใช้"
                    className="theme-input w-full rounded-lg px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">รหัสผ่าน</label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="กรอกรหัสผ่าน"
                      className="theme-input w-full rounded-lg px-3.5 py-2.5 pr-10 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((p) => !p)}
                      className="absolute inset-y-0 right-0 flex items-center px-3 opacity-65 hover:opacity-100 cursor-pointer"
                      aria-label="แสดงหรือซ่อนรหัสผ่าน"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="theme-btn-primary mt-2 w-full rounded-lg px-4 py-2.5 text-sm font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ'}
                </button>
              </form>
            )}

            {/* Register Form */}
            {mode === 'register' && (
              <form onSubmit={handleRegister} className="mt-4 flex flex-1 flex-col gap-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium">ชื่อผู้ใช้ *</label>
                    <input
                      type="text"
                      required
                      value={regUsername}
                      onChange={(e) => setRegUsername(e.target.value)}
                      placeholder="somchai01"
                      className="theme-input w-full rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">ชื่อ-นามสกุล *</label>
                    <input
                      type="text"
                      required
                      value={regFullName}
                      onChange={(e) => setRegFullName(e.target.value)}
                      placeholder="สมชาย ใจดี"
                      className="theme-input w-full rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium">อีเมล</label>
                    <input
                      type="email"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="theme-input w-full rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">เบอร์โทร</label>
                    <input
                      type="tel"
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      placeholder="08x-xxx-xxxx"
                      className="theme-input w-full rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">แผนก / ห้องเรียน / ชั้นปี</label>
                  <input
                    type="text"
                    value={regDept}
                    onChange={(e) => setRegDept(e.target.value)}
                    placeholder="เช่น ห้อง ม.6/1 หรือ ฝ่ายไอที"
                    className="theme-input w-full rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">รหัสผ่าน (อย่างน้อย 6 ตัวอักษร) *</label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="ตั้งรหัสผ่าน"
                    className="theme-input w-full rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="theme-btn-primary mt-1 inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold disabled:opacity-60 cursor-pointer"
                >
                  <UserPlus className="h-4 w-4" />
                  <span>{submitting ? 'กำลังสมัครสมาชิก...' : 'สมัครสมาชิก'}</span>
                </button>
              </form>
            )}

            {/* Admin Login / One-Time Setup */}
            {mode === 'admin' && (
              <form onSubmit={handleAdminSubmit} className="mt-4 flex flex-1 flex-col gap-3.5">
                <div
                  className="flex items-start gap-2.5 rounded-lg p-3 text-xs"
                  style={{
                    background: 'var(--theme-accent-soft)',
                    color: 'var(--theme-text)',
                  }}
                >
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--theme-accent)' }} />
                  <span>
                    {adminConfigured
                      ? `เข้าสู่ระบบหลังบ้านผู้ดูแลระบบ (${adminUsernameHint}) เพื่อจัดการงานซ่อม สมาชิก และประกาศ`
                      : `ตั้งค่ารหัสผ่านผู้ดูแลระบบ (${adminUsernameHint}) ครั้งแรก ระบบจะเข้ารหัสและบันทึกไว้อย่างปลอดภัย`}
                  </span>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">ชื่อผู้ดูแลระบบ</label>
                  <input
                    type="text"
                    required
                    value={adminUser}
                    onChange={(e) => setAdminUser(e.target.value)}
                    className="theme-input w-full rounded-lg px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">
                    {adminConfigured ? 'รหัสผ่านผู้ดูแล' : 'ตั้งรหัสผ่านผู้ดูแล (อย่างน้อย 6 ตัวอักษร)'}
                  </label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={adminConfigured ? 1 : 6}
                    value={adminPass}
                    onChange={(e) => setAdminPass(e.target.value)}
                    placeholder="กรอกรหัสผ่าน"
                    className="theme-input w-full rounded-lg px-3.5 py-2.5 text-sm"
                  />
                </div>
                {!adminConfigured && (
                  <div>
                    <label className="mb-1 block text-xs font-medium">ยืนยันรหัสผ่านผู้ดูแล</label>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={adminConfirmPass}
                      onChange={(e) => setAdminConfirmPass(e.target.value)}
                      placeholder="กรอกรหัสผ่านอีกครั้ง"
                      className="theme-input w-full rounded-lg px-3.5 py-2.5 text-sm"
                    />
                  </div>
                )}
                <button
                  type="submit"
                  disabled={submitting}
                  className="theme-btn-primary mt-1 w-full rounded-lg px-4 py-2.5 text-sm font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {submitting
                    ? 'กำลังตรวจสอบ...'
                    : adminConfigured
                      ? 'เข้าสู่ระบบหลังบ้าน'
                      : 'ตั้งค่าและเข้าสู่ระบบหลังบ้าน'}
                </button>
              </form>
            )}
          </section>
        </div>

        {/* Live Theme Switcher Bar on Landing */}
        <section className="theme-card-flat flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="shrink-0">
            <p className="text-xs font-semibold">ลองเปลี่ยนธีมได้เลย (7 ธีม)</p>
            <p className="text-[11px]" style={{ color: 'var(--theme-text-muted)' }}>
              ธีมปัจจุบัน: {themeMeta.nameTh} — {themeMeta.decorations}
            </p>
          </div>
          <ThemePicker
            theme={theme}
            onSelectTheme={onSelectTheme}
            decorationLevel={decorationLevel}
            onChangeDecorationLevel={onChangeDecorationLevel}
            compact
          />
        </section>
      </main>
    </div>
  );
}
