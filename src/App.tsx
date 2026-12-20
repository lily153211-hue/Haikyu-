import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Clock,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Palette,
  Plus,
  Search,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Volume2,
  VolumeX,
  Wrench,
  X,
} from 'lucide-react';
import { AdminPanel } from './components/AdminPanel';
import { AuthScreen } from './components/AuthScreen';
import { ConfirmModal } from './components/ConfirmModal';
import { GoogleSheetsPanel } from './components/GoogleSheetsPanel';
import { ThemeBackdrop } from './components/ThemeBackdrop';
import {
  CardCornerBow,
  CornerRibbons,
  HangingCharms,
  THEME_BURST_LABELS,
  ThemeMascot,
  TitleHat,
  TopFrameGarland,
  ViewportTopBunting,
} from './components/ThemeDecorations';
import { ThemeEffects, triggerThemeBurst } from './components/ThemeEffects';
import { ThemePicker } from './components/ThemePicker';
import { TicketDetailModal } from './components/TicketDetailModal';
import { TicketFormModal } from './components/TicketFormModal';
import { api, setApiSessionToken } from './lib/api';
import { googleSignIn, googleSignOut, initGoogleAuth } from './lib/firebaseAuth';
import {
  appendTicketToSheet,
  fetchSpreadsheetMeta,
  type SpreadsheetMeta,
} from './lib/googleSheets';
import { APP_THEMES, getThemeMeta } from './lib/themes';
import { playThemeChime } from './lib/themeSound';
import {
  STATUS_COLORS,
  STATUS_LABELS,
  URGENCY_COLORS,
  URGENCY_LABELS,
  type Announcement,
  type AppSettings,
  type AppStats,
  type AppView,
  type AuthUser,
  type ConfirmDialogState,
  type DecorationLevel,
  type RepairTicket,
  type ThemeId,
  type TicketStatus,
} from './types';

const THEME_STORAGE_KEY = 'fixcare_theme_id';
const DECO_STORAGE_KEY = 'fixcare_decoration_level';

const VALID_THEMES: ThemeId[] = [
  'snow',
  'autumn',
  'sakura',
  'forest',
  'midnight',
  'ocean',
  'lantern',
];

function readSavedTheme(): ThemeId {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY) as ThemeId | null;
    if (saved && VALID_THEMES.includes(saved)) return saved;
  } catch {
    // ignore storage errors
  }
  return 'snow';
}

function readSavedDeco(): DecorationLevel {
  try {
    const saved = localStorage.getItem(DECO_STORAGE_KEY) as DecorationLevel | null;
    if (saved === 'rich' || saved === 'light' || saved === 'off') return saved;
  } catch {
    // ignore storage errors
  }
  return 'rich';
}

export default function App() {
  const [theme, setTheme] = useState<ThemeId>(readSavedTheme);
  const [decorationLevel, setDecorationLevel] = useState<DecorationLevel>(readSavedDeco);
  const [soundEnabled, setSoundEnabled] = useState(false);

  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [googleAccessToken, setGoogleAccessToken] = useState<string | null>(null);
  const [googleEmail, setGoogleEmail] = useState<string | null>(null);
  const [isGoogleSigningIn, setIsGoogleSigningIn] = useState(false);
  const [googleNotice, setGoogleNotice] = useState<string | null>(null);

  const [adminConfigured, setAdminConfigured] = useState(true);
  const [adminUsernameHint, setAdminUsernameHint] = useState('Lily');

  const [view, setView] = useState<AppView>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [tickets, setTickets] = useState<RepairTicket[]>([]);
  const [stats, setStats] = useState<AppStats | null>(null);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [settings, setSettings] = useState<AppSettings>({
    organizationName: 'แจ้งซ่อมออนไลน์',
    maintenanceNotice: '',
    defaultSpreadsheetId: '',
    defaultSheetName: '',
  });
  const [dataLoading, setDataLoading] = useState(false);

  const [linkedMeta, setLinkedMeta] = useState<SpreadsheetMeta | null>(null);
  const [selectedSheetName, setSelectedSheetName] = useState('');

  const [ticketSearch, setTicketSearch] = useState('');
  const [ticketStatusFilter, setTicketStatusFilter] = useState<'all' | TicketStatus>('all');
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [activeTicket, setActiveTicket] = useState<RepairTicket | null>(null);

  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [toast, setToast] = useState<{ msg: string; tone: 'success' | 'error' } | null>(null);

  const notify = useCallback((msg: string, tone: 'success' | 'error' = 'success') => {
    setToast({ msg, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.msg === msg ? null : prev));
    }, 3600);
  }, []);

  // Apply theme attribute and Tailwind .dark class on <html>
  useEffect(() => {
    const meta = getThemeMeta(theme);
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.classList.toggle('dark', meta.isDark);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(DECO_STORAGE_KEY, decorationLevel);
    } catch {
      // ignore
    }
  }, [decorationLevel]);

  // Check admin configuration status and initialize Firebase auth listener
  useEffect(() => {
    api
      .getAdminStatus()
      .then((res) => {
        setAdminConfigured(res.configured);
        setAdminUsernameHint(res.username || 'Lily');
      })
      .catch(() => {
        setAdminConfigured(true);
      });

    const unsub = initGoogleAuth(
      (gUser, token) => {
        setGoogleAccessToken(token);
        setGoogleEmail(gUser.email || null);
        setIsCheckingAuth(false);
      },
      () => {
        setGoogleAccessToken(null);
        setGoogleEmail(null);
        setIsCheckingAuth(false);
      }
    );
    return unsub;
  }, []);

  const refreshWorkspace = useCallback(async (currentUser: AuthUser) => {
    setDataLoading(true);
    try {
      const [ticketRes, statsRes, annRes, setRes] = await Promise.all([
        api.getTickets({ scope: currentUser.role === 'admin' ? 'all' : 'mine' }),
        api.getStats(),
        api.getAnnouncements(),
        api.getSettings(),
      ]);
      setTickets(ticketRes.tickets);
      setStats(statsRes);
      setAnnouncements(annRes.announcements);
      setSettings(setRes.settings);
    } catch (err: unknown) {
      const typed = err as Error & { status?: number };
      if (typed.status === 401) {
        setApiSessionToken(null);
        setUser(null);
      } else {
        notify(typed.message || 'โหลดข้อมูลไม่สำเร็จ', 'error');
      }
    } finally {
      setDataLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    if (user) {
      void refreshWorkspace(user);
    }
  }, [user, refreshWorkspace]);

  // Auto-load saved spreadsheet metadata if user connected Google and admin saved a default sheet ID
  useEffect(() => {
    if (
      googleAccessToken &&
      !linkedMeta &&
      settings.defaultSpreadsheetId
    ) {
      fetchSpreadsheetMeta(settings.defaultSpreadsheetId, googleAccessToken)
        .then((meta) => {
          setLinkedMeta(meta);
          const tab =
            meta.sheets.includes(settings.defaultSheetName)
              ? settings.defaultSheetName
              : meta.sheets[0] || '';
          setSelectedSheetName(tab);
        })
        .catch(() => {
          // silently skip if user lacks permission on saved sheet
        });
    }
  }, [googleAccessToken, settings.defaultSpreadsheetId, settings.defaultSheetName, linkedMeta]);

  const handleGoogleLogin = async () => {
    setIsGoogleSigningIn(true);
    setGoogleNotice(null);
    try {
      const { user: gUser, accessToken, idToken } = await googleSignIn();
      setGoogleAccessToken(accessToken);
      setGoogleEmail(gUser.email || null);

      if (!user) {
        const session = await api.googleSession(accessToken, idToken, {
          uid: gUser.uid,
          email: gUser.email || '',
          displayName: gUser.displayName || gUser.email || 'สมาชิก Google',
        });
        setApiSessionToken(session.token);
        setUser(session.user);
        setView(session.user.role === 'admin' ? 'admin' : 'dashboard');
        notify(`ยินดีต้อนรับ ${session.user.fullName}`, 'success');
      } else {
        notify('เชื่อมต่อบัญชี Google Sheets เรียบร้อยแล้ว', 'success');
      }
    } catch (err: unknown) {
      const message = (err as Error).message || 'ยกเลิกหรือบล็อกหน้าต่างเข้าสู่ระบบ Google กรุณาอนุญาตป๊อปอัปแล้วลองใหม่';
      setGoogleNotice(message);
      if (user) notify(message, 'error');
    } finally {
      setIsGoogleSigningIn(false);
    }
  };

  const handleLocalAuthSuccess = (authedUser: AuthUser, sessionToken: string) => {
    setApiSessionToken(sessionToken);
    setUser(authedUser);
    setView(authedUser.role === 'admin' ? 'admin' : 'dashboard');
    notify(`ยินดีต้อนรับ ${authedUser.fullName}`, 'success');
  };

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch {
      // ignore
    }
    try {
      if (googleAccessToken) {
        await googleSignOut();
      }
    } catch {
      // ignore
    }
    setApiSessionToken(null);
    setUser(null);
    setGoogleAccessToken(null);
    setGoogleEmail(null);
    setLinkedMeta(null);
    setSelectedSheetName('');
    setTickets([]);
    setStats(null);
    setAnnouncements([]);
    setActiveTicket(null);
    setView('dashboard');
  };

  const handleTicketCreated = async (ticket: RepairTicket, autoAppendSheet: boolean) => {
    triggerThemeBurst({ count: 44 });
    playThemeChime(theme, soundEnabled);
    if (user) {
      await refreshWorkspace(user);
    }
    if (autoAppendSheet && googleAccessToken && linkedMeta && selectedSheetName) {
      try {
        await appendTicketToSheet(linkedMeta.spreadsheetId, selectedSheetName, ticket, googleAccessToken);
        notify(`ส่งใบแจ้งซ่อม ${ticket.ticketCode} และบันทึกลง Google Sheets แล้ว`, 'success');
      } catch {
        notify(`ส่งใบแจ้งซ่อม ${ticket.ticketCode} แล้ว แต่ซิงก์ลง Sheets ไม่สำเร็จ`, 'error');
      }
    } else {
      notify(`ส่งใบแจ้งซ่อม ${ticket.ticketCode} เรียบร้อยแล้ว`, 'success');
    }
  };

  const handleTicketUpdated = async (updated: RepairTicket) => {
    if (updated.status === 'completed') {
      triggerThemeBurst({ count: 46 });
      playThemeChime(theme, soundEnabled);
    }
    setActiveTicket(updated);
    if (user) {
      await refreshWorkspace(user);
    }
    notify(`อัปเดตใบแจ้งซ่อม ${updated.ticketCode} เรียบร้อยแล้ว`, 'success');
  };

  const handleRequestDeleteTicket = (ticket: RepairTicket) => {
    setConfirmDialog({
      title: `ลบใบแจ้งซ่อม ${ticket.ticketCode}?`,
      description: `ต้องการลบ "${ticket.title}" ออกจากระบบถาวรหรือไม่? การกระทำนี้ไม่สามารถย้อนกลับได้`,
      confirmLabel: 'ลบใบแจ้งซ่อม',
      tone: 'danger',
      onConfirm: async () => {
        setConfirmBusy(true);
        try {
          await api.deleteTicket(ticket.id);
          setConfirmDialog(null);
          if (activeTicket?.id === ticket.id) setActiveTicket(null);
          if (user) await refreshWorkspace(user);
          notify(`ลบใบแจ้งซ่อม ${ticket.ticketCode} เรียบร้อยแล้ว`, 'success');
        } catch (err: unknown) {
          setConfirmDialog(null);
          notify((err as Error).message || 'ลบใบแจ้งซ่อมไม่สำเร็จ', 'error');
        } finally {
          setConfirmBusy(false);
        }
      },
    });
  };

  const handleRequestCancelTicket = (ticket: RepairTicket) => {
    setConfirmDialog({
      title: `ยกเลิกใบแจ้งซ่อม ${ticket.ticketCode}?`,
      description: `ต้องการยกเลิกรายการ "${ticket.title}" หรือไม่?`,
      confirmLabel: 'ยืนยันยกเลิก',
      tone: 'danger',
      onConfirm: async () => {
        setConfirmBusy(true);
        try {
          const { ticket: updated } = await api.updateTicket(ticket.id, { action: 'cancel' });
          setConfirmDialog(null);
          setActiveTicket(updated);
          if (user) await refreshWorkspace(user);
          notify(`ยกเลิกใบแจ้งซ่อม ${ticket.ticketCode} แล้ว`, 'success');
        } catch (err: unknown) {
          setConfirmDialog(null);
          notify((err as Error).message || 'ไม่สามารถยกเลิกได้', 'error');
        } finally {
          setConfirmBusy(false);
        }
      },
    });
  };

  const handleLinkSheetChange = async (meta: SpreadsheetMeta | null, sheetName: string) => {
    setLinkedMeta(meta);
    setSelectedSheetName(sheetName);
    if (user?.role === 'admin') {
      try {
        await api.updateSettings({
          defaultSpreadsheetId: meta?.spreadsheetId || '',
          defaultSheetName: sheetName,
        });
      } catch {
        // non-blocking
      }
    }
  };

  const visibleTickets = useMemo(() => {
    const q = ticketSearch.trim().toLowerCase();
    return tickets.filter((t) => {
      if (ticketStatusFilter !== 'all' && t.status !== ticketStatusFilter) return false;
      if (q) {
        return (
          t.ticketCode.toLowerCase().includes(q) ||
          t.title.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q) ||
          t.location.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [tickets, ticketSearch, ticketStatusFilter]);

  const themeMeta = getThemeMeta(theme);

  if (isCheckingAuth) {
    return (
      <div className="theme-canvas flex min-h-screen items-center justify-center">
        <ThemeBackdrop theme={theme} decorationLevel={decorationLevel} />
        <div className="relative z-10 flex flex-col items-center gap-3 text-sm" style={{ color: 'var(--theme-text-muted)' }}>
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-current border-t-transparent" style={{ color: 'var(--theme-accent)' }} />
          <span>กำลังโหลดระบบแจ้งซ่อมออนไลน์...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="theme-canvas relative min-h-screen">
        <ThemeBackdrop theme={theme} decorationLevel={decorationLevel} />
        <ThemeEffects theme={theme} decorationLevel={decorationLevel} />
        <ThemeMascot theme={theme} level={decorationLevel} soundEnabled={soundEnabled} />
        <AuthScreen
          theme={theme}
          onSelectTheme={setTheme}
          decorationLevel={decorationLevel}
          onChangeDecorationLevel={setDecorationLevel}
          soundEnabled={soundEnabled}
          onToggleSound={() => setSoundEnabled((s) => !s)}
          adminConfigured={adminConfigured}
          adminUsernameHint={adminUsernameHint}
          isGoogleSigningIn={isGoogleSigningIn}
          googleNotice={googleNotice}
          onGoogleSignIn={() => void handleGoogleLogin()}
          onAuthSuccess={handleLocalAuthSuccess}
          onAdminConfigured={() => setAdminConfigured(true)}
        />
      </div>
    );
  }

  const navItems: { id: AppView; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'dashboard', label: 'ภาพรวม', icon: LayoutDashboard },
    { id: 'tickets', label: 'รายการแจ้งซ่อม', icon: ClipboardList },
    { id: 'sheets', label: 'Google Sheets', icon: FileSpreadsheet },
    { id: 'announcements', label: 'ประกาศ', icon: Megaphone },
    { id: 'themes', label: 'ธีม', icon: Palette },
  ];

  const isAdmin = user.role === 'admin';

  return (
    <div className="theme-canvas relative flex min-h-screen flex-col">
      <ThemeBackdrop theme={theme} decorationLevel={decorationLevel} />
      <ThemeEffects theme={theme} decorationLevel={decorationLevel} />
      <ThemeMascot theme={theme} level={decorationLevel} soundEnabled={soundEnabled} />

      {/* Top Bar Contract: [Brand wordmark] — [4-5 single-line nav links] — [1 primary action] */}
      <header className="theme-header sticky top-0 z-30 flex items-center justify-between gap-8 px-4 py-3 md:px-6">
        <button
          type="button"
          onClick={() => setView('dashboard')}
          className="relative flex items-center gap-2 text-lg font-bold tracking-tight whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span
            className="relative flex h-7 w-7 items-center justify-center rounded-lg"
            style={{ background: 'var(--theme-accent)', color: 'var(--theme-accent-contrast)' }}
          >
            <TitleHat theme={theme} level={decorationLevel} size="sm" />
            <Wrench className="h-3.5 w-3.5" />
          </span>
          <span>แจ้งซ่อมออนไลน์</span>
        </button>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
          {navItems.map((item) => {
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className="relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                style={{
                  color: active ? 'var(--theme-accent)' : 'var(--theme-text-muted)',
                  borderBottom: active ? '2px solid var(--theme-accent)' : '2px solid transparent',
                }}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setFormModalOpen(true)}
            className="theme-btn-primary inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>แจ้งซ่อม</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="theme-btn-ghost inline-flex h-9 w-9 items-center justify-center rounded-lg md:hidden cursor-pointer"
            aria-label="เปิดเมนู"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </header>
      <ViewportTopBunting theme={theme} level={decorationLevel} />

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-x-0 top-[61px] z-30 border-b p-4 md:hidden"
          style={{
            background: 'var(--theme-surface-solid)',
            borderColor: 'var(--theme-border-strong)',
          }}
        >
          <div className="flex flex-col gap-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setView(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium cursor-pointer"
                  style={{
                    background: active ? 'var(--theme-accent-soft)' : 'transparent',
                    color: active ? 'var(--theme-accent)' : 'var(--theme-text)',
                  }}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setView('admin');
                  setMobileMenuOpen(false);
                }}
                className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium cursor-pointer"
                style={{
                  background: view === 'admin' ? 'var(--theme-accent-soft)' : 'transparent',
                  color: view === 'admin' ? 'var(--theme-accent)' : 'var(--theme-text)',
                }}
              >
                <ShieldCheck className="h-4 w-4" />
                <span>หลังบ้านแอดมิน</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="mt-2 flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-red-600 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              <span>ออกจากระบบ</span>
            </button>
          </div>
        </div>
      )}

      {/* Optional Admin Maintenance Notice */}
      {settings.maintenanceNotice && (
        <div
          className="relative z-10 px-4 py-2 text-center text-xs font-medium"
          style={{
            background: 'var(--theme-accent-soft)',
            color: 'var(--theme-text)',
            borderBottom: '1px solid var(--theme-border)',
          }}
        >
          {settings.maintenanceNotice}
        </div>
      )}

      {/* Main Workspace Layout */}
      <div className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-1 gap-6 px-4 py-6 md:px-6">
        {/* Desktop Workspace Sidebar */}
        <aside className="hidden lg:flex w-60 shrink-0 flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="theme-card theme-card-interactive relative rounded-2xl p-4 pt-5">
              <TopFrameGarland theme={theme} level={decorationLevel} />
              <CardCornerBow theme={theme} level={decorationLevel} />
              <p className="text-xs" style={{ color: 'var(--theme-text-muted)' }}>
                {isAdmin ? 'ผู้ดูแลระบบ' : user.department || 'สมาชิก'}
              </p>
              <p className="relative mt-0.5 inline-block max-w-full truncate text-sm font-bold">
                <TitleHat theme={theme} level={decorationLevel} size="sm" />
                <span className={decorationLevel !== 'off' ? 'pl-2' : ''}>{user.fullName}</span>
              </p>
              <p className="truncate text-xs font-mono" style={{ color: 'var(--theme-text-muted)' }}>
                @{user.username}
              </p>
              <div className="mt-4 space-y-1.5">
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => setView('admin')}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors cursor-pointer"
                    style={{
                      background: view === 'admin' ? 'var(--theme-accent)' : 'var(--theme-accent-soft)',
                      color: view === 'admin' ? 'var(--theme-accent-contrast)' : 'var(--theme-accent)',
                    }}
                  >
                    <ShieldCheck className="h-4 w-4" />
                    <span>หลังบ้านแอดมิน</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setView('sheets')}
                  className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs font-medium transition-colors cursor-pointer"
                  style={{
                    background: 'var(--theme-surface-alt)',
                    color: 'var(--theme-text)',
                  }}
                >
                  <span className="inline-flex items-center gap-2">
                    <FileSpreadsheet className="h-4 w-4" style={{ color: 'var(--theme-accent)' }} />
                    <span>Sheets</span>
                  </span>
                  <span className="text-[11px]" style={{ color: 'var(--theme-text-muted)' }}>
                    {googleAccessToken ? (linkedMeta ? 'เชื่อมแล้ว' : 'พร้อมใช้') : 'ยังไม่เชื่อม'}
                  </span>
                </button>
              </div>
            </div>

            <div className="theme-card-flat theme-card-interactive relative rounded-2xl p-4 space-y-3">
              <CardCornerBow theme={theme} level={decorationLevel} />
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                  <Sparkles className="h-3.5 w-3.5" style={{ color: 'var(--theme-accent)' }} />
                  ธีมปัจจุบัน
                </span>
                <button
                  type="button"
                  onClick={() => setView('themes')}
                  className="text-xs font-medium hover:underline cursor-pointer"
                  style={{ color: 'var(--theme-accent)' }}
                >
                  ดูทั้งหมด
                </button>
              </div>
              <p className="text-xs font-medium">
                {themeMeta.nameTh} ({themeMeta.nameEn})
              </p>
              <ThemePicker
                theme={theme}
                onSelectTheme={setTheme}
                decorationLevel={decorationLevel}
                onChangeDecorationLevel={setDecorationLevel}
                compact
              />
              <div className="flex items-center gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    triggerThemeBurst({ count: 42 });
                    playThemeChime(theme, soundEnabled);
                  }}
                  className="theme-btn-primary inline-flex flex-1 items-center justify-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer"
                >
                  <Sparkles className="h-3 w-3" />
                  <span>{THEME_BURST_LABELS[theme]}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const others = APP_THEMES.filter((t) => t.id !== theme);
                    const pick = others[Math.floor(Math.random() * others.length)];
                    if (pick) {
                      setTheme(pick.id);
                      triggerThemeBurst({ count: 32 });
                      playThemeChime(pick.id, soundEnabled);
                    }
                  }}
                  title="สุ่มธีม"
                  aria-label="สุ่มธีม"
                  className="theme-btn-ghost inline-flex h-7 w-7 items-center justify-center rounded-lg shrink-0 cursor-pointer"
                >
                  <Shuffle className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => setSoundEnabled((s) => !s)}
                  title={soundEnabled ? 'ปิดเสียงกระดิ่ง' : 'เปิดเสียงกระดิ่ง'}
                  aria-label={soundEnabled ? 'ปิดเสียงกระดิ่ง' : 'เปิดเสียงกระดิ่ง'}
                  className="theme-btn-ghost inline-flex h-7 w-7 items-center justify-center rounded-lg shrink-0 cursor-pointer"
                >
                  {soundEnabled ? <Volume2 className="h-3 w-3" /> : <VolumeX className="h-3 w-3" />}
                </button>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void handleLogout()}
            className="theme-btn-ghost inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-medium cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            <span>ออกจากระบบ</span>
          </button>
        </aside>

        {/* Main Content Viewport */}
        <main className="min-w-0 flex-1 space-y-6 pb-12">
          {/* Dashboard Overview */}
          {view === 'dashboard' && (
            <div className="space-y-6">
              {/* Hero Welcome Banner reacting to active theme */}
              <div className="theme-card relative rounded-2xl">
                <CornerRibbons theme={theme} level={decorationLevel} showBottom />
                <div className="relative min-h-[190px] w-full overflow-hidden rounded-2xl">
                  <TopFrameGarland theme={theme} level={decorationLevel} />
                  <HangingCharms theme={theme} level={decorationLevel} />
                  <img
                    src={themeMeta.bannerImage || '/src/assets/images/hero_repair_hub_1797765394658.jpg'}
                    alt={settings.organizationName}
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                  <div className="absolute inset-0" style={{ background: 'var(--theme-hero-scrim)' }} />
                  <div className="relative z-10 flex flex-col justify-end gap-4 p-6 text-white md:flex-row md:items-end md:justify-between md:p-8">
                    <div>
                      <p className="text-xs font-medium text-white/85">
                        {settings.organizationName} · ธีม{themeMeta.nameTh}
                      </p>
                      <h1 className="relative mt-2 inline-block w-fit text-2xl font-bold tracking-tight md:text-3xl">
                        <TitleHat theme={theme} level={decorationLevel} size="md" />
                        สวัสดีคุณ {user.fullName}
                      </h1>
                      <p className="mt-1.5 max-w-xl text-sm text-white/90">
                        {isAdmin
                          ? 'จัดการใบแจ้งซ่อมทั้งหมด ตรวจสอบสถิติ ซิงก์ Google Sheets และส่งประกาศถึงสมาชิกได้จากที่นี่'
                          : 'แจ้งซ่อมอุปกรณ์ได้ภายในไม่กี่คลิก พร้อมติดตามสถานะการซ่อมแบบเรียลไทม์'}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setFormModalOpen(true)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-slate-900 hover:bg-slate-100 whitespace-nowrap cursor-pointer"
                      >
                        <Wrench className="h-3.5 w-3.5" />
                        <span>แจ้งซ่อมใหม่</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setView('themes')}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/50 bg-white/15 px-4 py-2 text-xs font-semibold text-white backdrop-blur hover:bg-white/25 whitespace-nowrap cursor-pointer"
                      >
                        <Palette className="h-3.5 w-3.5" />
                        <span>เปลี่ยนธีม (7)</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Real KPI Row */}
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  {
                    label: isAdmin ? 'ใบแจ้งซ่อมทั้งหมด' : 'รายการแจ้งซ่อมของฉัน',
                    value: stats?.totalTickets ?? 0,
                    icon: ClipboardList,
                    color: 'var(--theme-accent)',
                  },
                  {
                    label: 'รอดำเนินการ',
                    value: stats?.byStatus.pending ?? 0,
                    icon: Clock,
                    color: STATUS_COLORS.pending,
                  },
                  {
                    label: 'กำลังดำเนินการ',
                    value: stats?.byStatus.in_progress ?? 0,
                    icon: Wrench,
                    color: STATUS_COLORS.in_progress,
                  },
                  {
                    label: 'ซ่อมเสร็จสิ้น',
                    value: stats?.byStatus.completed ?? 0,
                    icon: CheckCircle2,
                    color: STATUS_COLORS.completed,
                  },
                ].map((kpi) => {
                  const Icon = kpi.icon;
                  return (
                    <div
                      key={kpi.label}
                      className="theme-card-flat theme-card-interactive relative flex items-center justify-between rounded-xl p-5"
                    >
                      <CardCornerBow theme={theme} level={decorationLevel} />
                      <div>
                        <p className="text-xs font-medium" style={{ color: 'var(--theme-text-muted)' }}>
                          {kpi.label}
                        </p>
                        <p className="mt-1.5 text-3xl font-bold tabular-nums" style={{ color: kpi.color }}>
                          {dataLoading ? '—' : kpi.value}
                        </p>
                      </div>
                      <Icon className="h-7 w-7 opacity-25" style={{ color: kpi.color }} />
                    </div>
                  );
                })}
              </div>

              {/* Recent tickets + Latest announcements */}
              <div className="grid gap-5 lg:grid-cols-12">
                <section className="theme-card theme-card-interactive relative rounded-2xl p-5 pt-6 lg:col-span-8">
                  <TopFrameGarland theme={theme} level={decorationLevel} />
                  <CardCornerBow theme={theme} level={decorationLevel} />
                  <div className="flex items-center justify-between pb-3" style={{ borderBottom: '1px solid var(--theme-border)' }}>
                    <h2 className="text-base font-semibold">รายการแจ้งซ่อมล่าสุด</h2>
                    <button
                      type="button"
                      onClick={() => setView('tickets')}
                      className="text-xs font-medium hover:underline cursor-pointer"
                      style={{ color: 'var(--theme-accent)' }}
                    >
                      ดูทั้งหมด
                    </button>
                  </div>

                  {dataLoading ? (
                    <div className="mt-4 space-y-2.5">
                      {[1, 2, 3].map((n) => (
                        <div key={n} className="h-14 animate-pulse rounded-xl" style={{ background: 'var(--theme-surface-alt)' }} />
                      ))}
                    </div>
                  ) : tickets.length === 0 ? (
                    <div className="py-12 text-center">
                      <p className="text-sm font-medium">ยังไม่มีรายการแจ้งซ่อมในระบบ</p>
                      <p className="mt-1 text-xs" style={{ color: 'var(--theme-text-muted)' }}>
                        เริ่มต้นแจ้งซ่อมรายการแรก หรือดึงข้อมูลจากไฟล์ Google Sheets ของคุณ
                      </p>
                      <button
                        type="button"
                        onClick={() => setFormModalOpen(true)}
                        className="theme-btn-primary mt-4 inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer"
                      >
                        <Plus className="h-4 w-4" />
                        <span>แจ้งซ่อมรายการแรก</span>
                      </button>
                    </div>
                  ) : (
                    <ul className="divide-y" style={{ borderColor: 'var(--theme-border)' }}>
                      {tickets.slice(0, 5).map((t) => (
                        <li key={t.id}>
                          <button
                            type="button"
                            onClick={() => setActiveTicket(t)}
                            className="flex w-full flex-col gap-1.5 py-3.5 text-left transition-opacity hover:opacity-80 sm:flex-row sm:items-center sm:justify-between cursor-pointer"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold">{t.title}</p>
                              <p className="mt-0.5 text-xs" style={{ color: 'var(--theme-text-muted)' }}>
                                <span className="font-mono tabular-nums">{t.ticketCode}</span> · {t.category} · {t.location}
                              </p>
                            </div>
                            <div className="flex items-center gap-3 text-xs shrink-0">
                              <span style={{ color: URGENCY_COLORS[t.urgency] }}>
                                {URGENCY_LABELS[t.urgency]}
                              </span>
                              <span aria-hidden="true" style={{ color: 'var(--theme-text-muted)' }}>·</span>
                              <span className="font-semibold" style={{ color: STATUS_COLORS[t.status] }}>
                                {STATUS_LABELS[t.status]}
                              </span>
                            </div>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                <section className="theme-card theme-card-interactive relative rounded-2xl p-5 pt-6 lg:col-span-4 space-y-3">
                  <TopFrameGarland theme={theme} level={decorationLevel} />
                  <CardCornerBow theme={theme} level={decorationLevel} />
                  <div className="flex items-center justify-between pb-3" style={{ borderBottom: '1px solid var(--theme-border)' }}>
                    <h2 className="text-base font-semibold">ประกาศล่าสุด</h2>
                    <button
                      type="button"
                      onClick={() => setView('announcements')}
                      className="text-xs font-medium hover:underline cursor-pointer"
                      style={{ color: 'var(--theme-accent)' }}
                    >
                      ทั้งหมด
                    </button>
                  </div>
                  {announcements.length === 0 ? (
                    <p className="py-8 text-center text-xs" style={{ color: 'var(--theme-text-muted)' }}>
                      ยังไม่มีประกาศจากผู้ดูแลระบบ
                    </p>
                  ) : (
                    announcements.slice(0, 3).map((ann) => (
                      <div key={ann.id} className="rounded-xl p-3.5" style={{ background: 'var(--theme-surface-alt)' }}>
                        <p
                          className="text-[11px] font-semibold"
                          style={{
                            color:
                              ann.level === 'warning'
                                ? '#d97706'
                                : ann.level === 'success'
                                  ? '#16a34a'
                                  : 'var(--theme-accent)',
                          }}
                        >
                          {ann.level === 'warning' ? 'แจ้งเตือน' : ann.level === 'success' ? 'อัปเดต' : 'ประชาสัมพันธ์'}
                        </p>
                        <p className="mt-1 text-sm font-semibold">{ann.title}</p>
                        <p className="mt-1 line-clamp-2 text-xs" style={{ color: 'var(--theme-text-muted)' }}>
                          {ann.message}
                        </p>
                      </div>
                    ))
                  )}
                </section>
              </div>
            </div>
          )}

          {/* Tickets List View */}
          {view === 'tickets' && (
            <section className="space-y-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-xs font-medium" style={{ color: 'var(--theme-text-muted)' }}>
                    {isAdmin ? 'รายการทั้งหมดในระบบ' : 'รายการแจ้งซ่อมของคุณ'}
                  </p>
                  <h2 className="mt-1 text-2xl font-bold tracking-tight">ติดตามรายการแจ้งซ่อม</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setFormModalOpen(true)}
                  className="theme-btn-primary inline-flex items-center gap-1.5 self-start rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>แจ้งซ่อมใหม่</span>
                </button>
              </div>

              <div className="theme-card relative rounded-2xl">
                <CardCornerBow theme={theme} level={decorationLevel} />
                <div className="overflow-hidden rounded-2xl">
                  <div
                    className="relative flex flex-col gap-3 p-4 pt-5 sm:flex-row sm:items-center"
                    style={{ borderBottom: '1px solid var(--theme-border)' }}
                  >
                    <TopFrameGarland theme={theme} level={decorationLevel} />
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 opacity-50" />
                    <input
                      type="text"
                      value={ticketSearch}
                      onChange={(e) => setTicketSearch(e.target.value)}
                      placeholder="ค้นหารหัสแจ้งซ่อม หัวข้อ หมวดหมู่ หรือห้อง..."
                      className="theme-input w-full rounded-lg py-2 pl-9 pr-3 text-xs"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-1 rounded-lg p-1" style={{ background: 'var(--theme-surface-alt)' }}>
                    {(
                      [
                        { id: 'all', label: 'ทั้งหมด' },
                        { id: 'pending', label: 'รอ' },
                        { id: 'in_progress', label: 'กำลังทำ' },
                        { id: 'completed', label: 'เสร็จแล้ว' },
                        { id: 'cancelled', label: 'ยกเลิก' },
                      ] as const
                    ).map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setTicketStatusFilter(s.id)}
                        className="rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer"
                        style={{
                          background: ticketStatusFilter === s.id ? 'var(--theme-surface-solid)' : 'transparent',
                          color: ticketStatusFilter === s.id ? 'var(--theme-text)' : 'var(--theme-text-muted)',
                        }}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>

                {visibleTickets.length === 0 ? (
                  <div className="p-12 text-center">
                    <p className="text-sm font-medium">ไม่พบรายการแจ้งซ่อม</p>
                    <p className="mt-1 text-xs" style={{ color: 'var(--theme-text-muted)' }}>
                      ลองเปลี่ยนตัวกรองหรือกดปุ่มแจ้งซ่อมใหม่ด้านบน
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[740px] border-collapse text-left text-xs">
                      <thead>
                        <tr style={{ background: 'var(--theme-surface-alt)', borderBottom: '1px solid var(--theme-border)' }}>
                          <th className="px-4 py-3 font-semibold">รหัส</th>
                          <th className="px-4 py-3 font-semibold">หัวข้อปัญหา</th>
                          <th className="px-4 py-3 font-semibold">สถานที่</th>
                          <th className="px-4 py-3 font-semibold">ความเร่งด่วน</th>
                          <th className="px-4 py-3 font-semibold">สถานะ</th>
                          <th className="px-4 py-3 text-right font-semibold">วันที่แจ้ง</th>
                        </tr>
                      </thead>
                      <tbody>
                        {visibleTickets.map((t) => (
                          <tr
                            key={t.id}
                            onClick={() => setActiveTicket(t)}
                            className="cursor-pointer transition-colors hover:bg-black/5 dark:hover:bg-white/5"
                            style={{ borderBottom: '1px solid var(--theme-border)' }}
                          >
                            <td className="px-4 py-3 font-mono font-semibold tabular-nums whitespace-nowrap" style={{ color: 'var(--theme-accent)' }}>
                              {t.ticketCode}
                            </td>
                            <td className="px-4 py-3">
                              <p className="font-semibold">{t.title}</p>
                              <p className="text-[11px]" style={{ color: 'var(--theme-text-muted)' }}>
                                {t.category}
                              </p>
                            </td>
                            <td className="px-4 py-3">{t.location}</td>
                            <td className="px-4 py-3 font-medium" style={{ color: URGENCY_COLORS[t.urgency] }}>
                              {URGENCY_LABELS[t.urgency]}
                            </td>
                            <td className="px-4 py-3 font-semibold" style={{ color: STATUS_COLORS[t.status] }}>
                              {STATUS_LABELS[t.status]}
                            </td>
                            <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap" style={{ color: 'var(--theme-text-muted)' }}>
                              {new Date(t.createdAt).toLocaleDateString('th-TH')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                </div>
              </div>
            </section>
          )}

          {/* Google Sheets View */}
          {view === 'sheets' && (
            <GoogleSheetsPanel
              googleAccessToken={googleAccessToken}
              googleEmail={googleEmail}
              isGoogleSigningIn={isGoogleSigningIn}
              onConnectGoogle={() => void handleGoogleLogin()}
              onAuthExpired={() => setGoogleAccessToken(null)}
              tickets={tickets}
              linkedMeta={linkedMeta}
              selectedSheetName={selectedSheetName}
              onLinkChange={(meta, tab) => void handleLinkSheetChange(meta, tab)}
              onImported={() => void refreshWorkspace(user)}
              onNotify={notify}
              requestConfirm={(d) => setConfirmDialog(d)}
              closeConfirm={() => setConfirmDialog(null)}
              setConfirmBusy={setConfirmBusy}
              isAdmin={isAdmin}
            />
          )}

          {/* Announcements View */}
          {view === 'announcements' && (
            <section className="space-y-5">
              <div>
                <p className="text-xs font-medium" style={{ color: 'var(--theme-text-muted)' }}>
                  ข่าวสารจากทีมช่างและผู้ดูแลระบบ
                </p>
                <h2 className="mt-1 text-2xl font-bold tracking-tight">ประกาศทั้งหมด</h2>
              </div>
              {announcements.length === 0 ? (
                <div className="theme-card rounded-2xl p-12 text-center text-sm" style={{ color: 'var(--theme-text-muted)' }}>
                  ยังไม่มีประกาศในขณะนี้
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {announcements.map((ann) => (
                    <article key={ann.id} className="theme-card theme-card-interactive relative rounded-2xl p-5 pt-6">
                      <TopFrameGarland theme={theme} level={decorationLevel} />
                      <CardCornerBow theme={theme} level={decorationLevel} />
                      <p
                        className="text-xs font-medium"
                        style={{
                          color:
                            ann.level === 'warning'
                              ? '#d97706'
                              : ann.level === 'success'
                                ? '#16a34a'
                                : 'var(--theme-accent)',
                        }}
                      >
                        {ann.level === 'warning' ? 'แจ้งเตือน' : ann.level === 'success' ? 'อัปเดตเสร็จสิ้น' : 'ประชาสัมพันธ์'} ·{' '}
                        <span className="tabular-nums" style={{ color: 'var(--theme-text-muted)' }}>
                          {new Date(ann.createdAt).toLocaleString('th-TH')}
                        </span>
                      </p>
                      <h3 className="mt-1.5 text-base font-bold">{ann.title}</h3>
                      <p className="mt-2 text-sm leading-relaxed whitespace-pre-wrap" style={{ color: 'var(--theme-text-muted)' }}>
                        {ann.message}
                      </p>
                      <p className="mt-3 text-xs" style={{ color: 'var(--theme-text-muted)' }}>
                        โดย {ann.createdBy}
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Themes View */}
          {view === 'themes' && (
            <ThemePicker
              theme={theme}
              onSelectTheme={setTheme}
              decorationLevel={decorationLevel}
              onChangeDecorationLevel={setDecorationLevel}
            />
          )}

          {/* Admin Backend View */}
          {view === 'admin' && isAdmin && (
            <AdminPanel
              adminName={user.fullName}
              tickets={tickets}
              stats={stats}
              announcements={announcements}
              settings={settings}
              onSelectTicket={(t) => setActiveTicket(t)}
              onRequestDeleteTicket={handleRequestDeleteTicket}
              onRefreshAll={() => void refreshWorkspace(user)}
              onNotify={notify}
              requestConfirm={(d) => setConfirmDialog(d)}
              closeConfirm={() => setConfirmDialog(null)}
              setConfirmBusy={setConfirmBusy}
              googleAccessToken={googleAccessToken}
              linkedMeta={linkedMeta}
              onSheetMetaUpdated={(meta) => void handleLinkSheetChange(meta, selectedSheetName || meta.sheets[0] || '')}
            />
          )}
        </main>
      </div>

      {/* Modals */}
      <TicketFormModal
        open={formModalOpen}
        defaultPhone={user.phone}
        hasLinkedSheet={Boolean(googleAccessToken && linkedMeta && selectedSheetName)}
        onClose={() => setFormModalOpen(false)}
        onCreated={(ticket, autoAppend) => void handleTicketCreated(ticket, autoAppend)}
      />

      <TicketDetailModal
        ticket={activeTicket}
        currentUser={user}
        onClose={() => setActiveTicket(null)}
        onUpdated={(updated) => void handleTicketUpdated(updated)}
        onRequestDelete={handleRequestDeleteTicket}
        onRequestCancel={handleRequestCancelTicket}
      />

      <ConfirmModal
        dialog={confirmDialog}
        busy={confirmBusy}
        onClose={() => {
          if (!confirmBusy) setConfirmDialog(null);
        }}
      />

      {/* Toast Feedback */}
      {toast && (
        <div
          className="fixed bottom-5 right-5 z-50 rounded-xl px-4 py-3 text-xs font-semibold shadow-xl"
          style={{
            background: toast.tone === 'error' ? '#dc2626' : 'var(--theme-accent)',
            color: toast.tone === 'error' ? '#ffffff' : 'var(--theme-accent-contrast)',
          }}
        >
          {toast.msg}
        </div>
      )}
    </div>
  );
}
