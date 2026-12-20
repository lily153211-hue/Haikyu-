import { useState, useEffect, useMemo, type FormEvent } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, Megaphone, Plus, Search, Trash2, Upload, Users } from 'lucide-react';
import { api } from '../lib/api';
import {
  MEMBER_SHEET_TAB,
  syncUsersToSheet,
  type SpreadsheetMeta,
} from '../lib/googleSheets';
import {
  STATUS_COLORS,
  STATUS_LABELS,
  URGENCY_COLORS,
  URGENCY_LABELS,
  type Announcement,
  type AppSettings,
  type AppStats,
  type ConfirmDialogState,
  type ManagedUser,
  type RepairTicket,
  type TicketStatus,
  type TicketUrgency,
} from '../types';

type AdminTab = 'overview' | 'tickets' | 'users' | 'announcements' | 'settings';

interface AdminPanelProps {
  adminName: string;
  tickets: RepairTicket[];
  stats: AppStats | null;
  announcements: Announcement[];
  settings: AppSettings;
  onSelectTicket: (ticket: RepairTicket) => void;
  onRequestDeleteTicket: (ticket: RepairTicket) => void;
  onRefreshAll: () => void;
  onNotify: (msg: string, tone?: 'success' | 'error') => void;
  requestConfirm: (dialog: ConfirmDialogState) => void;
  closeConfirm: () => void;
  setConfirmBusy: (busy: boolean) => void;
  googleAccessToken?: string | null;
  linkedMeta?: SpreadsheetMeta | null;
  onSheetMetaUpdated?: (meta: SpreadsheetMeta) => void;
}

function escapeCsvCell(raw: string): string {
  const s = String(raw ?? '');
  // Guard against spreadsheet formula injection
  const guarded = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${guarded.replace(/"/g, '""')}"`;
}

export function AdminPanel({
  adminName,
  tickets,
  stats,
  announcements,
  settings,
  onSelectTicket,
  onRequestDeleteTicket,
  onRefreshAll,
  onNotify,
  requestConfirm,
  closeConfirm,
  setConfirmBusy,
  googleAccessToken,
  linkedMeta,
  onSheetMetaUpdated,
}: AdminPanelProps) {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | TicketStatus>('all');
  const [urgencyFilter, setUrgencyFilter] = useState<'all' | TicketUrgency>('all');

  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [usersLoading, setUsersLoading] = useState(false);

  const [annTitle, setAnnTitle] = useState('');
  const [annMessage, setAnnMessage] = useState('');
  const [annLevel, setAnnLevel] = useState<'info' | 'warning' | 'success'>('info');
  const [annSaving, setAnnSaving] = useState(false);

  const [orgName, setOrgName] = useState(settings.organizationName);
  const [maintenanceNotice, setMaintenanceNotice] = useState(settings.maintenanceNotice);
  const [settingsSaving, setSettingsSaving] = useState(false);

  useEffect(() => {
    setOrgName(settings.organizationName);
    setMaintenanceNotice(settings.maintenanceNotice);
  }, [settings]);

  const loadUsers = async () => {
    setUsersLoading(true);
    try {
      const res = await api.getAdminUsers();
      setUsers(res.users);
    } catch (err: unknown) {
      onNotify((err as Error).message || 'โหลดรายชื่อสมาชิกไม่สำเร็จ', 'error');
    } finally {
      setUsersLoading(false);
    }
  };

  useEffect(() => {
    if (tab === 'users') {
      void loadUsers();
    }
  }, [tab]);

  const filteredTickets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tickets.filter((t) => {
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (urgencyFilter !== 'all' && t.urgency !== urgencyFilter) return false;
      if (q) {
        return (
          t.ticketCode.toLowerCase().includes(q) ||
          t.title.toLowerCase().includes(q) ||
          t.location.toLowerCase().includes(q) ||
          t.reporterName.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [tickets, search, statusFilter, urgencyFilter]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.username.toLowerCase().includes(q) ||
        u.fullName.toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.phone || '').toLowerCase().includes(q) ||
        (u.department || '').toLowerCase().includes(q)
    );
  }, [users, userSearch]);

  const statusChartData = useMemo(() => {
    if (!stats) return [];
    return (Object.keys(stats.byStatus) as TicketStatus[])
      .map((key) => ({
        name: STATUS_LABELS[key],
        value: stats.byStatus[key],
        color: STATUS_COLORS[key],
      }))
      .filter((d) => d.value > 0);
  }, [stats]);

  const categoryChartData = useMemo(() => {
    if (!stats) return [];
    return [...stats.byCategory].sort((a, b) => b.count - a.count).slice(0, 6);
  }, [stats]);

  const handleExportCsv = () => {
    const headers = [
      'รหัสแจ้งซ่อม',
      'หัวข้อ',
      'หมวดหมู่',
      'สถานที่',
      'ความเร่งด่วน',
      'สถานะ',
      'ผู้แจ้ง',
      'เบอร์ติดต่อ',
      'ช่างผู้รับผิดชอบ',
      'วันที่แจ้ง',
    ];
    const csvRows = [
      headers.map(escapeCsvCell).join(','),
      ...filteredTickets.map((t) =>
        [
          t.ticketCode,
          t.title,
          t.category,
          t.location,
          URGENCY_LABELS[t.urgency],
          STATUS_LABELS[t.status],
          t.reporterName,
          t.contactPhone,
          t.assignee,
          new Date(t.createdAt).toLocaleString('th-TH'),
        ]
          .map(escapeCsvCell)
          .join(',')
      ),
    ];
    const blob = new Blob(['\ufeff' + csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `repair-online-tickets-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('ดาวน์โหลดไฟล์ CSV เรียบร้อยแล้ว', 'success');
  };

  const handleExportUsersCsv = () => {
    const headers = [
      'ชื่อผู้ใช้',
      'ชื่อ-นามสกุล',
      'อีเมล',
      'เบอร์โทร',
      'แผนก/ห้องเรียน',
      'ช่องทางสมัคร',
      'จำนวนแจ้งซ่อม',
      'วันที่สมัคร',
    ];
    const csvRows = [
      headers.map(escapeCsvCell).join(','),
      ...filteredUsers.map((u) =>
        [
          u.username,
          u.fullName,
          u.email || '',
          u.phone || '',
          u.department || '',
          u.authProvider === 'google' ? 'Google' : 'บัญชีระบบ',
          String(u.ticketCount),
          u.createdAt ? new Date(u.createdAt).toLocaleString('th-TH') : '-',
        ]
          .map(escapeCsvCell)
          .join(',')
      ),
    ];
    const blob = new Blob(['\ufeff' + csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `repair-online-members-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('ดาวน์โหลดรายชื่อสมาชิก (CSV) เรียบร้อยแล้ว', 'success');
  };

  const handleSyncMembersToSheet = () => {
    if (!googleAccessToken || !linkedMeta) return;
    requestConfirm({
      title: `บันทึกรายชื่อสมาชิกลง "${linkedMeta.title}"?`,
      description: `ระบบจะอัปเดตแท็บ "${MEMBER_SHEET_TAB}" ด้วยข้อมูลผู้สมัครทั้งหมดจำนวน ${users.length} คน (ไม่รวมรหัสผ่าน) ยืนยันหรือไม่?`,
      confirmLabel: 'ยืนยันซิงก์รายชื่อสมาชิก',
      tone: 'primary',
      onConfirm: async () => {
        setConfirmBusy(true);
        try {
          const res = await syncUsersToSheet(linkedMeta.spreadsheetId, users, googleAccessToken);
          onSheetMetaUpdated?.(res.meta);
          closeConfirm();
          onNotify(`บันทึกรายชื่อสมาชิก ${res.count} คนลง Google Sheets สำเร็จ`, 'success');
        } catch (err: unknown) {
          closeConfirm();
          onNotify((err as Error).message || 'บันทึกรายชื่อสมาชิกลง Sheets ไม่สำเร็จ', 'error');
        } finally {
          setConfirmBusy(false);
        }
      },
    });
  };

  const handleCreateAnnouncement = async (e: FormEvent) => {
    e.preventDefault();
    setAnnSaving(true);
    try {
      await api.createAnnouncement({
        title: annTitle.trim(),
        message: annMessage.trim(),
        level: annLevel,
      });
      setAnnTitle('');
      setAnnMessage('');
      setAnnLevel('info');
      onRefreshAll();
      onNotify('เพิ่มประกาศระบบเรียบร้อยแล้ว', 'success');
    } catch (err: unknown) {
      onNotify((err as Error).message || 'สร้างประกาศไม่สำเร็จ', 'error');
    } finally {
      setAnnSaving(false);
    }
  };

  const handleDeleteAnnouncement = (ann: Announcement) => {
    requestConfirm({
      title: 'ลบประกาศนี้?',
      description: `ต้องการลบประกาศ "${ann.title}" ออกจากระบบหรือไม่?`,
      confirmLabel: 'ลบประกาศ',
      tone: 'danger',
      onConfirm: async () => {
        setConfirmBusy(true);
        try {
          await api.deleteAnnouncement(ann.id);
          closeConfirm();
          onRefreshAll();
          onNotify('ลบประกาศเรียบร้อยแล้ว', 'success');
        } catch (err: unknown) {
          closeConfirm();
          onNotify((err as Error).message || 'ลบประกาศไม่สำเร็จ', 'error');
        } finally {
          setConfirmBusy(false);
        }
      },
    });
  };

  const handleDeleteUser = (u: ManagedUser) => {
    requestConfirm({
      title: `ลบบัญชีสมาชิก "${u.username}"?`,
      description: `สมาชิก ${u.fullName} จะไม่สามารถเข้าสู่ระบบได้อีก (ประวัติใบแจ้งซ่อมเดิมจะยังคงอยู่)`,
      confirmLabel: 'ลบบัญชี',
      tone: 'danger',
      onConfirm: async () => {
        setConfirmBusy(true);
        try {
          await api.deleteAdminUser(u.id);
          closeConfirm();
          await loadUsers();
          onRefreshAll();
          onNotify('ลบบัญชีสมาชิกเรียบร้อยแล้ว', 'success');
        } catch (err: unknown) {
          closeConfirm();
          onNotify((err as Error).message || 'ลบบัญชีไม่สำเร็จ', 'error');
        } finally {
          setConfirmBusy(false);
        }
      },
    });
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSettingsSaving(true);
    try {
      await api.updateSettings({
        organizationName: orgName.trim(),
        maintenanceNotice: maintenanceNotice.trim(),
      });
      onRefreshAll();
      onNotify('บันทึกการตั้งค่าระบบแล้ว', 'success');
    } catch (err: unknown) {
      onNotify((err as Error).message || 'บันทึกการตั้งค่าไม่สำเร็จ', 'error');
    } finally {
      setSettingsSaving(false);
    }
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-medium" style={{ color: 'var(--theme-text-muted)' }}>
            ระบบหลังบ้านผู้ดูแล · ผู้ดูแลปัจจุบัน: {adminName}
          </p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight">ศูนย์จัดการหลังบ้านแอดมิน</h2>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={filteredTickets.length === 0}
          className="theme-btn-ghost inline-flex items-center gap-2 self-start rounded-lg px-4 py-2 text-xs font-medium whitespace-nowrap disabled:opacity-50 cursor-pointer"
        >
          <Download className="h-4 w-4" />
          <span>ดาวน์โหลด CSV ({filteredTickets.length})</span>
        </button>
      </div>

      {/* Admin Sub-Navigation */}
      <div
        className="flex flex-wrap items-center gap-1 rounded-xl p-1"
        style={{ background: 'var(--theme-surface-alt)', border: '1px solid var(--theme-border)' }}
      >
        {(
          [
            { id: 'overview', label: 'ภาพรวมและกราฟ' },
            { id: 'tickets', label: `ใบแจ้งซ่อม (${tickets.length})` },
            { id: 'users', label: `สมาชิก (${stats?.totalUsers ?? 0})` },
            { id: 'announcements', label: `ประกาศ (${announcements.length})` },
            { id: 'settings', label: 'ตั้งค่าระบบ' },
          ] as const
        ).map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className="rounded-lg px-3.5 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              style={{
                background: active ? 'var(--theme-surface-solid)' : 'transparent',
                color: active ? 'var(--theme-text)' : 'var(--theme-text-muted)',
                boxShadow: active ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
              }}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Overview Tab */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {[
              { label: 'รายการทั้งหมด', value: stats?.totalTickets ?? 0, color: 'var(--theme-text)' },
              { label: 'รอดำเนินการ', value: stats?.byStatus.pending ?? 0, color: STATUS_COLORS.pending },
              { label: 'กำลังดำเนินการ', value: stats?.byStatus.in_progress ?? 0, color: STATUS_COLORS.in_progress },
              { label: 'ซ่อมเสร็จสิ้น', value: stats?.byStatus.completed ?? 0, color: STATUS_COLORS.completed },
              { label: 'สมาชิกในระบบ', value: stats?.totalUsers ?? 0, color: 'var(--theme-accent)' },
            ].map((kpi) => (
              <div key={kpi.label} className="theme-card-flat rounded-xl p-4">
                <p className="text-xs font-medium" style={{ color: 'var(--theme-text-muted)' }}>
                  {kpi.label}
                </p>
                <p className="mt-2 text-2xl font-bold tabular-nums" style={{ color: kpi.color }}>
                  {kpi.value}
                </p>
              </div>
            ))}
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <div className="theme-card rounded-2xl p-5">
              <h3 className="text-sm font-semibold">สัดส่วนสถานะงานซ่อม</h3>
              {statusChartData.length === 0 ? (
                <div className="flex h-60 items-center justify-center text-xs" style={{ color: 'var(--theme-text-muted)' }}>
                  ยังไม่มีข้อมูลใบแจ้งซ่อมสำหรับแสดงกราฟ
                </div>
              ) : (
                <div className="mt-3 h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={statusChartData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={55}
                        outerRadius={88}
                        paddingAngle={3}
                      >
                        {statusChartData.map((entry, idx) => (
                          <Cell key={idx} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
              <div className="mt-2 flex flex-wrap justify-center gap-4 text-xs">
                {statusChartData.map((d) => (
                  <span key={d.name} className="tabular-nums">
                    <span className="font-semibold" style={{ color: d.color }}>
                      {d.name}
                    </span>{' '}
                    ({d.value})
                  </span>
                ))}
              </div>
            </div>

            <div className="theme-card rounded-2xl p-5">
              <h3 className="text-sm font-semibold">จำนวนงานแยกตามหมวดหมู่</h3>
              {categoryChartData.length === 0 ? (
                <div className="flex h-60 items-center justify-center text-xs" style={{ color: 'var(--theme-text-muted)' }}>
                  ยังไม่มีข้อมูลหมวดหมู่สำหรับแสดงกราฟ
                </div>
              ) : (
                <div className="mt-3 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={categoryChartData} layout="vertical" margin={{ left: 12, right: 16 }}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                      <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                      <YAxis
                        type="category"
                        dataKey="name"
                        width={130}
                        tick={{ fontSize: 11 }}
                      />
                      <Tooltip />
                      <Bar dataKey="count" name="จำนวน" fill="var(--theme-accent)" radius={[0, 6, 6, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          {stats?.avgRating !== null && stats?.avgRating !== undefined && (
            <div className="theme-card-flat rounded-xl p-4 text-sm">
              คะแนนความพึงพอใจเฉลี่ยจากผู้แจ้งซ่อม:{' '}
              <span className="font-bold tabular-nums" style={{ color: 'var(--theme-accent)' }}>
                {stats.avgRating} / 5.0
              </span>{' '}
              <span className="text-xs" style={{ color: 'var(--theme-text-muted)' }}>
                (จากทั้งหมด {stats.ratingCount} รายการประเมิน)
              </span>
            </div>
          )}
        </div>
      )}

      {/* Tickets Management Tab */}
      {tab === 'tickets' && (
        <div className="theme-card rounded-2xl overflow-hidden">
          <div
            className="flex flex-col gap-3 p-4 md:flex-row md:items-center"
            style={{ borderBottom: '1px solid var(--theme-border)' }}
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 opacity-50" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ค้นหารหัส, หัวข้อ, ห้อง, ชื่อผู้แจ้ง..."
                className="theme-input w-full rounded-lg py-2 pl-9 pr-3 text-xs"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | TicketStatus)}
              className="theme-input rounded-lg px-3 py-2 text-xs"
            >
              <option value="all">ทุกสถานะ</option>
              {(Object.keys(STATUS_LABELS) as TicketStatus[]).map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </select>
            <select
              value={urgencyFilter}
              onChange={(e) => setUrgencyFilter(e.target.value as 'all' | TicketUrgency)}
              className="theme-input rounded-lg px-3 py-2 text-xs"
            >
              <option value="all">ทุกระดับความเร่งด่วน</option>
              {(Object.keys(URGENCY_LABELS) as TicketUrgency[]).map((u) => (
                <option key={u} value={u}>
                  {URGENCY_LABELS[u]}
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto">
            {filteredTickets.length === 0 ? (
              <div className="p-10 text-center text-sm" style={{ color: 'var(--theme-text-muted)' }}>
                ไม่พบรายการแจ้งซ่อมตามเงื่อนไขที่เลือก
              </div>
            ) : (
              <table className="w-full min-w-[820px] border-collapse text-left text-xs">
                <thead>
                  <tr style={{ background: 'var(--theme-surface-alt)', borderBottom: '1px solid var(--theme-border)' }}>
                    <th className="px-4 py-3 font-semibold">รหัส</th>
                    <th className="px-4 py-3 font-semibold">หัวข้อ / สถานที่</th>
                    <th className="px-4 py-3 font-semibold">ผู้แจ้ง</th>
                    <th className="px-4 py-3 font-semibold">ความเร่งด่วน</th>
                    <th className="px-4 py-3 font-semibold">สถานะ</th>
                    <th className="px-4 py-3 font-semibold">ช่างผู้รับผิดชอบ</th>
                    <th className="px-4 py-3 text-right font-semibold">จัดการ</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTickets.map((t) => (
                    <tr
                      key={t.id}
                      className="transition-colors hover:bg-black/5 dark:hover:bg-white/5"
                      style={{ borderBottom: '1px solid var(--theme-border)' }}
                    >
                      <td className="px-4 py-3 font-mono font-semibold tabular-nums whitespace-nowrap" style={{ color: 'var(--theme-accent)' }}>
                        {t.ticketCode}
                      </td>
                      <td className="px-4 py-3 max-w-[260px]">
                        <button
                          type="button"
                          onClick={() => onSelectTicket(t)}
                          className="text-left font-semibold hover:underline cursor-pointer"
                        >
                          {t.title}
                        </button>
                        <p className="mt-0.5 truncate" style={{ color: 'var(--theme-text-muted)' }}>
                          {t.category} · {t.location}
                        </p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">{t.reporterName}</td>
                      <td className="px-4 py-3 whitespace-nowrap font-medium" style={{ color: URGENCY_COLORS[t.urgency] }}>
                        {URGENCY_LABELS[t.urgency]}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap font-semibold" style={{ color: STATUS_COLORS[t.status] }}>
                        {STATUS_LABELS[t.status]}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap" style={{ color: 'var(--theme-text-muted)' }}>
                        {t.assignee || 'ยังไม่มอบหมาย'}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onSelectTicket(t)}
                            className="theme-btn-ghost rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer"
                          >
                            อัปเดต
                          </button>
                          <button
                            type="button"
                            onClick={() => onRequestDeleteTicket(t)}
                            className="rounded-md p-1.5 text-red-600 hover:bg-red-500/10 cursor-pointer"
                            aria-label={`ลบ ${t.ticketCode}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* Users Management Tab */}
      {tab === 'users' && (
        <div className="theme-card rounded-2xl overflow-hidden">
          <div
            className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between"
            style={{ borderBottom: '1px solid var(--theme-border)' }}
          >
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4" style={{ color: 'var(--theme-accent)' }} />
              <h3 className="text-sm font-semibold">รายชื่อผู้สมัครและสมาชิกทั้งหมด ({users.length})</h3>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-[200px] flex-1 sm:flex-initial">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 opacity-50" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="ค้นหาชื่อ อีเมล เบอร์ แผนก..."
                  className="theme-input w-full rounded-lg py-1.5 pl-8 pr-3 text-xs"
                />
              </div>
              <button
                type="button"
                onClick={handleExportUsersCsv}
                disabled={filteredUsers.length === 0}
                className="theme-btn-ghost inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap disabled:opacity-50 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>CSV สมาชิก</span>
              </button>
              {googleAccessToken && linkedMeta && (
                <button
                  type="button"
                  onClick={handleSyncMembersToSheet}
                  disabled={users.length === 0}
                  className="theme-btn-primary inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap disabled:opacity-50 cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>ซิงก์สมาชิกไป Sheets</span>
                </button>
              )}
            </div>
          </div>
          <div className="overflow-x-auto">
            {usersLoading ? (
              <div className="p-6 space-y-2.5">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-10 animate-pulse rounded-lg" style={{ background: 'var(--theme-surface-alt)' }} />
                ))}
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="p-10 text-center text-sm" style={{ color: 'var(--theme-text-muted)' }}>
                {users.length === 0
                  ? 'ยังไม่มีสมาชิกที่ลงทะเบียนในระบบ'
                  : 'ไม่พบรายชื่อสมาชิกตามคำค้นหา'}
              </div>
            ) : (
              <table className="w-full min-w-[820px] border-collapse text-left text-xs">
                <thead>
                  <tr style={{ background: 'var(--theme-surface-alt)', borderBottom: '1px solid var(--theme-border)' }}>
                    <th className="px-4 py-3 font-semibold">ชื่อผู้ใช้</th>
                    <th className="px-4 py-3 font-semibold">ชื่อ-นามสกุล</th>
                    <th className="px-4 py-3 font-semibold">อีเมล / โทร</th>
                    <th className="px-4 py-3 font-semibold">แผนก/ห้อง</th>
                    <th className="px-4 py-3 font-semibold">ช่องทางสมัคร</th>
                    <th className="px-4 py-3 font-semibold">วันที่สมัคร</th>
                    <th className="px-4 py-3 text-right font-semibold">แจ้งซ่อม</th>
                    <th className="px-4 py-3 text-right font-semibold">จัดการ</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((u) => (
                    <tr key={u.id} style={{ borderBottom: '1px solid var(--theme-border)' }}>
                      <td className="px-4 py-3 font-mono font-medium">{u.username}</td>
                      <td className="px-4 py-3 font-medium">{u.fullName}</td>
                      <td className="px-4 py-3" style={{ color: 'var(--theme-text-muted)' }}>
                        {u.email || '-'} {u.phone ? `· ${u.phone}` : ''}
                      </td>
                      <td className="px-4 py-3">{u.department || '-'}</td>
                      <td className="px-4 py-3" style={{ color: 'var(--theme-text-muted)' }}>
                        {u.authProvider === 'google' ? 'Google' : 'บัญชีระบบ'}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap tabular-nums" style={{ color: 'var(--theme-text-muted)' }}>
                        {u.createdAt ? new Date(u.createdAt).toLocaleString('th-TH') : '-'}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums">{u.ticketCount}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteUser(u)}
                          className="rounded-md p-1.5 text-red-600 hover:bg-red-500/10 cursor-pointer"
                          aria-label={`ลบบัญชี ${u.username}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* Announcements Tab */}
      {tab === 'announcements' && (
        <div className="grid gap-5 lg:grid-cols-12">
          <form onSubmit={handleCreateAnnouncement} className="theme-card rounded-2xl p-5 space-y-3.5 lg:col-span-5">
            <div className="flex items-center gap-2">
              <Megaphone className="h-4 w-4" style={{ color: 'var(--theme-accent)' }} />
              <h3 className="text-sm font-semibold">สร้างประกาศใหม่</h3>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">หัวข้อประกาศ</label>
              <input
                type="text"
                required
                value={annTitle}
                onChange={(e) => setAnnTitle(e.target.value)}
                placeholder="เช่น ปิดปรับปรุงระบบน้ำประปาอาคาร 1"
                className="theme-input w-full rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">ระดับความสำคัญ</label>
              <select
                value={annLevel}
                onChange={(e) => setAnnLevel(e.target.value as 'info' | 'warning' | 'success')}
                className="theme-input w-full rounded-lg px-3 py-2 text-sm"
              >
                <option value="info">ข่าวประชาสัมพันธ์ทั่วไป</option>
                <option value="warning">แจ้งเตือนเร่งด่วน</option>
                <option value="success">อัปเดตดำเนินการเสร็จสิ้น</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">รายละเอียด</label>
              <textarea
                rows={4}
                required
                value={annMessage}
                onChange={(e) => setAnnMessage(e.target.value)}
                placeholder="ระบุวันที่ เวลา และพื้นที่ที่ได้รับผลกระทบ"
                className="theme-input w-full resize-none rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={annSaving}
              className="theme-btn-primary inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>{annSaving ? 'กำลังเผยแพร่...' : 'เผยแพร่ประกาศ'}</span>
            </button>
          </form>

          <div className="theme-card rounded-2xl p-5 lg:col-span-7 space-y-3">
            <h3 className="text-sm font-semibold">ประกาศที่เผยแพร่อยู่ ({announcements.length})</h3>
            {announcements.length === 0 ? (
              <p className="py-10 text-center text-xs" style={{ color: 'var(--theme-text-muted)' }}>
                ยังไม่มีประกาศในระบบ
              </p>
            ) : (
              announcements.map((ann) => (
                <div
                  key={ann.id}
                  className="flex items-start justify-between gap-3 rounded-xl p-4"
                  style={{ background: 'var(--theme-surface-alt)' }}
                >
                  <div>
                    <p className="text-xs font-medium" style={{ color: ann.level === 'warning' ? '#d97706' : ann.level === 'success' ? '#16a34a' : 'var(--theme-accent)' }}>
                      {ann.level === 'warning' ? 'แจ้งเตือน' : ann.level === 'success' ? 'อัปเดตเสร็จสิ้น' : 'ประชาสัมพันธ์'} ·{' '}
                      <span className="tabular-nums" style={{ color: 'var(--theme-text-muted)' }}>
                        {new Date(ann.createdAt).toLocaleString('th-TH')}
                      </span>
                    </p>
                    <h4 className="mt-1 text-sm font-semibold">{ann.title}</h4>
                    <p className="mt-1 text-xs leading-relaxed whitespace-pre-wrap" style={{ color: 'var(--theme-text-muted)' }}>
                      {ann.message}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteAnnouncement(ann)}
                    className="rounded-lg p-1.5 text-red-600 hover:bg-red-500/10 cursor-pointer shrink-0"
                    aria-label={`ลบประกาศ ${ann.title}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Settings Tab */}
      {tab === 'settings' && (
        <form onSubmit={handleSaveSettings} className="theme-card max-w-xl rounded-2xl p-6 space-y-4">
          <h3 className="text-base font-semibold">ตั้งค่าข้อมูลองค์กรและแบนเนอร์แจ้งเตือน</h3>
          <div>
            <label className="mb-1 block text-xs font-medium">ชื่อหน่วยงาน / โรงเรียน / โครงงาน</label>
            <input
              type="text"
              required
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
              className="theme-input w-full rounded-lg px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">ข้อความแจ้งเตือนด่วนด้านบนเว็บ (เว้นว่างเพื่อซ่อน)</label>
            <textarea
              rows={3}
              value={maintenanceNotice}
              onChange={(e) => setMaintenanceNotice(e.target.value)}
              placeholder="เช่น ระบบซ่อมบำรุงเปิดให้บริการปกติ วันจันทร์-ศุกร์ 08:30 - 16:30 น."
              className="theme-input w-full resize-none rounded-lg px-3.5 py-2.5 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={settingsSaving}
            className="theme-btn-primary rounded-lg px-5 py-2.5 text-sm font-semibold cursor-pointer"
          >
            {settingsSaving ? 'กำลังบันทึก...' : 'บันทึกการตั้งค่า'}
          </button>
        </form>
      )}
    </section>
  );
}
