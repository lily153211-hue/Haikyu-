import { useState, useEffect, type FormEvent } from 'react';
import {
  Download,
  ExternalLink,
  FilePlus2,
  FileSpreadsheet,
  Link2,
  RefreshCw,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { api } from '../lib/api';
import {
  MEMBER_SHEET_TAB,
  SheetsAuthError,
  createRepairSpreadsheet,
  extractSpreadsheetId,
  fetchSpreadsheetMeta,
  mapSheetRowsToImportPayload,
  readSheetRows,
  syncTicketsToSheet,
  syncUsersToSheet,
  type SpreadsheetMeta,
} from '../lib/googleSheets';
import type { ConfirmDialogState, RepairTicket } from '../types';
import { GoogleSignInButton } from './GoogleSignInButton';

interface GoogleSheetsPanelProps {
  googleAccessToken: string | null;
  googleEmail: string | null;
  isGoogleSigningIn: boolean;
  onConnectGoogle: () => void;
  onAuthExpired: () => void;
  tickets: RepairTicket[];
  linkedMeta: SpreadsheetMeta | null;
  selectedSheetName: string;
  onLinkChange: (meta: SpreadsheetMeta | null, sheetName: string) => void;
  onImported: () => void;
  onNotify: (msg: string, tone?: 'success' | 'error') => void;
  requestConfirm: (dialog: ConfirmDialogState) => void;
  closeConfirm: () => void;
  setConfirmBusy: (busy: boolean) => void;
  isAdmin?: boolean;
}

export function GoogleSheetsPanel({
  googleAccessToken,
  googleEmail,
  isGoogleSigningIn,
  onConnectGoogle,
  onAuthExpired,
  tickets,
  linkedMeta,
  selectedSheetName,
  onLinkChange,
  onImported,
  onNotify,
  requestConfirm,
  closeConfirm,
  setConfirmBusy,
  isAdmin = false,
}: GoogleSheetsPanelProps) {
  const [newTitle, setNewTitle] = useState('แจ้งซ่อมออนไลน์ - บันทึกรายการ');
  const [connectUrl, setConnectUrl] = useState('');
  const [rows, setRows] = useState<string[][]>([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadRows = async (meta: SpreadsheetMeta, tab: string) => {
    if (!googleAccessToken || !tab) return;
    setLoading(true);
    setError(null);
    try {
      const fetched = await readSheetRows(meta.spreadsheetId, tab, googleAccessToken);
      setRows(fetched);
    } catch (err: unknown) {
      if (err instanceof SheetsAuthError) {
        onAuthExpired();
        setError(err.message);
      } else {
        setError((err as Error).message || 'ไม่สามารถอ่านข้อมูลจากชีตได้');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (googleAccessToken && linkedMeta && selectedSheetName) {
      void loadRows(linkedMeta, selectedSheetName);
    } else {
      setRows([]);
    }
  }, [googleAccessToken, linkedMeta?.spreadsheetId, selectedSheetName]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!googleAccessToken) return;
    setCreating(true);
    setError(null);
    try {
      const meta = await createRepairSpreadsheet(newTitle, googleAccessToken);
      const firstTab = meta.sheets[0] || 'รายการแจ้งซ่อม';
      onLinkChange(meta, firstTab);
      onNotify(`สร้างไฟล์ Google Sheets "${meta.title}" สำเร็จแล้ว`, 'success');
    } catch (err: unknown) {
      if (err instanceof SheetsAuthError) {
        onAuthExpired();
      }
      setError((err as Error).message || 'สร้างไฟล์ Google Sheets ไม่สำเร็จ');
    } finally {
      setCreating(false);
    }
  };

  const handleConnect = async (e: FormEvent) => {
    e.preventDefault();
    if (!googleAccessToken) return;
    const spreadsheetId = extractSpreadsheetId(connectUrl);
    if (!spreadsheetId) {
      setError('ลิงก์หรือรหัสไฟล์ Google Sheets ไม่ถูกต้อง');
      return;
    }
    setConnecting(true);
    setError(null);
    try {
      const meta = await fetchSpreadsheetMeta(spreadsheetId, googleAccessToken);
      const firstTab = meta.sheets[0] || '';
      onLinkChange(meta, firstTab);
      setConnectUrl('');
      onNotify(`เชื่อมต่อไฟล์ "${meta.title}" เรียบร้อยแล้ว`, 'success');
    } catch (err: unknown) {
      if (err instanceof SheetsAuthError) {
        onAuthExpired();
      }
      setError((err as Error).message || 'เชื่อมต่อไฟล์ไม่สำเร็จ');
    } finally {
      setConnecting(false);
    }
  };

  const handleSyncToSheet = () => {
    if (!googleAccessToken || !linkedMeta || !selectedSheetName) return;
    requestConfirm({
      title: `อัปเดตข้อมูลไปยัง "${linkedMeta.title}"?`,
      description: `ระบบจะเขียนทับแท็บ "${selectedSheetName}" ด้วยรายการแจ้งซ่อมทั้งหมดจำนวน ${tickets.length} รายการ (รวมหัวตาราง 13 คอลัมน์) ยืนยันดำเนินการหรือไม่?`,
      confirmLabel: 'ยืนยันซิงก์ไปยัง Sheets',
      tone: 'primary',
      onConfirm: async () => {
        setConfirmBusy(true);
        try {
          const count = await syncTicketsToSheet(
            linkedMeta.spreadsheetId,
            selectedSheetName,
            tickets,
            googleAccessToken
          );
          await loadRows(linkedMeta, selectedSheetName);
          closeConfirm();
          onNotify(`ซิงก์ข้อมูลจำนวน ${count} รายการไปยัง Google Sheets สำเร็จ`, 'success');
        } catch (err: unknown) {
          closeConfirm();
          if (err instanceof SheetsAuthError) {
            onAuthExpired();
          }
          setError((err as Error).message || 'ซิงก์ข้อมูลไม่สำเร็จ');
        } finally {
          setConfirmBusy(false);
        }
      },
    });
  };

  const handleSyncMembersToSheet = () => {
    if (!googleAccessToken || !linkedMeta || !isAdmin) return;
    requestConfirm({
      title: `บันทึกรายชื่อสมาชิกลง "${linkedMeta.title}"?`,
      description: `ระบบจะดึงรายชื่อผู้สมัครทั้งหมดและอัปเดตลงแท็บ "${MEMBER_SHEET_TAB}" (ไม่รวมรหัสผ่าน) ยืนยันหรือไม่?`,
      confirmLabel: 'ยืนยันซิงก์สมาชิก',
      tone: 'primary',
      onConfirm: async () => {
        setConfirmBusy(true);
        try {
          const { users } = await api.getAdminUsers();
          const res = await syncUsersToSheet(linkedMeta.spreadsheetId, users, googleAccessToken);
          onLinkChange(res.meta, MEMBER_SHEET_TAB);
          await loadRows(res.meta, MEMBER_SHEET_TAB);
          closeConfirm();
          onNotify(`บันทึกรายชื่อผู้สมัคร ${res.count} คนลงแท็บ "${MEMBER_SHEET_TAB}" สำเร็จ`, 'success');
        } catch (err: unknown) {
          closeConfirm();
          if (err instanceof SheetsAuthError) {
            onAuthExpired();
          }
          setError((err as Error).message || 'บันทึกรายชื่อสมาชิกลง Sheets ไม่สำเร็จ');
        } finally {
          setConfirmBusy(false);
        }
      },
    });
  };

  const handleImportFromSheet = () => {
    const payload = mapSheetRowsToImportPayload(rows);
    if (payload.length === 0) {
      onNotify('ไม่พบข้อมูลแถวแจ้งซ่อมให้ดึงเข้าจากชีตนี้', 'error');
      return;
    }
    requestConfirm({
      title: 'นำเข้าข้อมูลจาก Google Sheets?',
      description: `พบรายการในแท็บ "${selectedSheetName}" จำนวน ${payload.length} แถว ระบบจะนำเข้ารายการใหม่ที่ยังไม่มีรหัสซ้ำเข้าสู่แอป`,
      confirmLabel: 'ยืนยันนำเข้าข้อมูล',
      tone: 'primary',
      onConfirm: async () => {
        setConfirmBusy(true);
        try {
          const { importedCount } = await api.importTickets(payload);
          closeConfirm();
          onImported();
          onNotify(`นำเข้าข้อมูลสำเร็จ ${importedCount} รายการ`, 'success');
        } catch (err: unknown) {
          closeConfirm();
          setError((err as Error).message || 'นำเข้าข้อมูลไม่สำเร็จ');
        } finally {
          setConfirmBusy(false);
        }
      },
    });
  };

  const handleDisconnectSheet = () => {
    if (!linkedMeta) return;
    requestConfirm({
      title: 'ยกเลิกการเชื่อมต่อสเปรดชีตนี้?',
      description: `ไฟล์ "${linkedMeta.title}" จะไม่ถูกลบออกจาก Google Drive ของคุณ แค่ยกเลิกการเชื่อมโยงในแอปนี้`,
      confirmLabel: 'ยกเลิกการเชื่อมต่อ',
      tone: 'danger',
      onConfirm: () => {
        onLinkChange(null, '');
        setRows([]);
        closeConfirm();
        onNotify('ยกเลิกการเชื่อมโยงไฟล์ Google Sheets แล้ว', 'success');
      },
    });
  };

  // Not connected to Google OAuth yet
  if (!googleAccessToken) {
    return (
      <section className="theme-card rounded-2xl p-8 text-center">
        <div
          className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl"
          style={{ background: 'var(--theme-accent-soft)', color: 'var(--theme-accent)' }}
        >
          <FileSpreadsheet className="h-7 w-7" />
        </div>
        <h2 className="mt-4 text-xl font-bold">เชื่อมต่อ Google Sheets</h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed" style={{ color: 'var(--theme-text-muted)' }}>
          เข้าสู่ระบบด้วยบัญชี Google เพื่อให้แอปสามารถสร้างไฟล์สเปรดชีตใหม่ อ่านรายการแจ้งซ่อม และซิงก์ข้อมูลระหว่างเว็บกับ Google Sheets ได้จริงโดยขออนุญาตจากคุณ
        </p>
        <div className="mx-auto mt-6 max-w-xs">
          <GoogleSignInButton
            onClick={onConnectGoogle}
            disabled={isGoogleSigningIn}
            label={isGoogleSigningIn ? 'กำลังเชื่อมต่อ...' : 'Sign in with Google'}
          />
        </div>
        {error && (
          <p className="mt-4 text-xs text-red-600">{error}</p>
        )}
      </section>
    );
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium" style={{ color: 'var(--theme-text-muted)' }}>
            Google Sheets API · บัญชีที่เชื่อมต่อ: {googleEmail || 'Google Account'}
          </p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight">
            จัดการและซิงก์ข้อมูล Google Sheets
          </h2>
        </div>
        {linkedMeta && (
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={linkedMeta.spreadsheetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="theme-btn-ghost inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium whitespace-nowrap"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>เปิดใน Google Sheets</span>
            </a>
            <button
              type="button"
              onClick={handleDisconnectSheet}
              className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium text-red-600 hover:bg-red-500/10 whitespace-nowrap cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>ยกเลิกเชื่อมโยง</span>
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-700 dark:text-red-300">
          <span>{error}</span>
          {linkedMeta && (
            <button
              type="button"
              onClick={() => void loadRows(linkedMeta, selectedSheetName)}
              className="underline font-medium cursor-pointer"
            >
              ลองอีกครั้ง
            </button>
          )}
        </div>
      )}

      {/* Link or Create Spreadsheet cards */}
      {!linkedMeta && (
        <div className="grid gap-5 md:grid-cols-2">
          <form onSubmit={handleCreate} className="theme-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <FilePlus2 className="h-5 w-5" style={{ color: 'var(--theme-accent)' }} />
              <h3 className="text-base font-semibold">สร้างไฟล์ Google Sheets ใหม่</h3>
            </div>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--theme-text-muted)' }}>
              ระบบจะสร้างไฟล์สเปรดชีตใหม่พร้อม 2 แท็บอัตโนมัติ: &ldquo;รายการแจ้งซ่อม&rdquo; (13 คอลัมน์) และ &ldquo;รายชื่อสมาชิก&rdquo; (8 คอลัมน์)
            </p>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="ชื่อไฟล์ Google Sheets"
              className="theme-input w-full rounded-lg px-3.5 py-2.5 text-sm"
            />
            <button
              type="submit"
              disabled={creating}
              className="theme-btn-primary inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold w-full cursor-pointer"
            >
              <FilePlus2 className="h-4 w-4" />
              <span>{creating ? 'กำลังสร้างไฟล์...' : 'สร้างไฟล์แจ้งซ่อมใหม่'}</span>
            </button>
          </form>

          <form onSubmit={handleConnect} className="theme-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <Link2 className="h-5 w-5" style={{ color: 'var(--theme-accent)' }} />
              <h3 className="text-base font-semibold">เชื่อมต่อไฟล์ที่มีอยู่แล้ว</h3>
            </div>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--theme-text-muted)' }}>
              วางลิงก์ Google Sheets หรือรหัส Spreadsheet ID เพื่อให้แอปอ่านรายชื่อแท็บจริงและดึงข้อมูล
            </p>
            <input
              type="text"
              required
              value={connectUrl}
              onChange={(e) => setConnectUrl(e.target.value)}
              placeholder="https://docs.google.com/spreadsheets/d/..."
              className="theme-input w-full rounded-lg px-3.5 py-2.5 text-sm"
            />
            <button
              type="submit"
              disabled={connecting}
              className="theme-btn-ghost inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold w-full cursor-pointer"
            >
              <Link2 className="h-4 w-4" />
              <span>{connecting ? 'กำลังเชื่อมต่อ...' : 'เชื่อมต่อไฟล์นี้'}</span>
            </button>
          </form>
        </div>
      )}

      {/* Linked Spreadsheet Live Workspace */}
      {linkedMeta && (
        <div className="theme-card rounded-2xl overflow-hidden">
          <div
            className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between"
            style={{ borderBottom: '1px solid var(--theme-border)' }}
          >
            <div className="flex flex-wrap items-center gap-3">
              <div>
                <h3 className="text-base font-semibold">{linkedMeta.title}</h3>
                <p className="text-xs font-mono" style={{ color: 'var(--theme-text-muted)' }}>
                  ID: {linkedMeta.spreadsheetId}
                </p>
              </div>
              {linkedMeta.sheets.length > 0 && (
                <select
                  value={selectedSheetName}
                  onChange={(e) => onLinkChange(linkedMeta, e.target.value)}
                  className="theme-input rounded-lg px-3 py-1.5 text-xs font-medium"
                  aria-label="เลือกแท็บสเปรดชีต"
                >
                  {linkedMeta.sheets.map((tab) => (
                    <option key={tab} value={tab}>
                      แท็บ: {tab}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void loadRows(linkedMeta, selectedSheetName)}
                disabled={loading}
                className="theme-btn-ghost inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium whitespace-nowrap cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>รีเฟรช</span>
              </button>
              <button
                type="button"
                onClick={handleImportFromSheet}
                disabled={loading || rows.length <= 1}
                className="theme-btn-ghost inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium whitespace-nowrap disabled:opacity-50 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>ดึงเข้าแอป</span>
              </button>
              {isAdmin && (
                <button
                  type="button"
                  onClick={handleSyncMembersToSheet}
                  disabled={loading}
                  className="theme-btn-ghost inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium whitespace-nowrap disabled:opacity-50 cursor-pointer"
                >
                  <Users className="h-3.5 w-3.5" />
                  <span>ซิงก์สมาชิก</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleSyncToSheet}
                disabled={loading}
                className="theme-btn-primary inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap disabled:opacity-50 cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>ซิงก์ไป Sheets ({tickets.length})</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            {loading ? (
              <div className="p-6 space-y-3">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="h-9 w-full animate-pulse rounded-lg"
                    style={{ background: 'var(--theme-surface-alt)' }}
                  />
                ))}
              </div>
            ) : rows.length === 0 ? (
              <div className="p-10 text-center">
                <p className="text-sm font-medium">แท็บนี้ยังไม่มีข้อมูล</p>
                <p className="mt-1 text-xs" style={{ color: 'var(--theme-text-muted)' }}>
                  กดปุ่ม &ldquo;ซิงก์ไป Sheets&rdquo; เพื่อเขียนหัวตารางและรายการแจ้งซ่อมปัจจุบันลงในสเปรดชีตนี้
                </p>
              </div>
            ) : (
              <table className="w-full min-w-[780px] border-collapse text-left text-xs">
                <thead>
                  <tr style={{ background: 'var(--theme-surface-alt)', borderBottom: '1px solid var(--theme-border)' }}>
                    {rows[0].map((col, idx) => (
                      <th key={idx} className="whitespace-nowrap px-4 py-3 font-semibold">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(1).length === 0 ? (
                    <tr>
                      <td
                        colSpan={rows[0].length}
                        className="px-4 py-8 text-center"
                        style={{ color: 'var(--theme-text-muted)' }}
                      >
                        มีหัวตารางแล้ว แต่ยังไม่มีแถวข้อมูลรายการแจ้งซ่อม
                      </td>
                    </tr>
                  ) : (
                    rows.slice(1).map((r, rIdx) => (
                      <tr
                        key={rIdx}
                        className="transition-colors hover:bg-black/5 dark:hover:bg-white/5"
                        style={{ borderBottom: '1px solid var(--theme-border)' }}
                      >
                        {rows[0].map((_, cIdx) => (
                          <td
                            key={cIdx}
                            className={`max-w-[220px] truncate px-4 py-2.5 ${cIdx === 0 ? 'font-mono tabular-nums font-medium' : ''}`}
                            title={r[cIdx] || ''}
                          >
                            {r[cIdx] || '-'}
                          </td>
                        ))}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
