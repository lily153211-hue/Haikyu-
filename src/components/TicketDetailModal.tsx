import { useState, useEffect, type FormEvent } from 'react';
import { Clock, MapPin, Phone, Star, Trash2, User, X } from 'lucide-react';
import { api } from '../lib/api';
import {
  STATUS_COLORS,
  STATUS_LABELS,
  URGENCY_COLORS,
  URGENCY_LABELS,
  type AuthUser,
  type RepairTicket,
  type TicketStatus,
  type TicketUrgency,
} from '../types';

interface TicketDetailModalProps {
  ticket: RepairTicket | null;
  currentUser: AuthUser;
  onClose: () => void;
  onUpdated: (ticket: RepairTicket) => void;
  onRequestDelete: (ticket: RepairTicket) => void;
  onRequestCancel: (ticket: RepairTicket) => void;
}

export function TicketDetailModal({
  ticket,
  currentUser,
  onClose,
  onUpdated,
  onRequestDelete,
  onRequestCancel,
}: TicketDetailModalProps) {
  const isAdmin = currentUser.role === 'admin';
  const [status, setStatus] = useState<TicketStatus>('pending');
  const [urgency, setUrgency] = useState<TicketUrgency>('normal');
  const [assignee, setAssignee] = useState('');
  const [technicianNote, setTechnicianNote] = useState('');
  const [rating, setRating] = useState<number>(5);
  const [ratingComment, setRatingComment] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (ticket) {
      setStatus(ticket.status);
      setUrgency(ticket.urgency);
      setAssignee(ticket.assignee);
      setTechnicianNote(ticket.technicianNote);
      setRating(ticket.rating || 5);
      setRatingComment(ticket.ratingComment || '');
      setError(null);
    }
  }, [ticket]);

  if (!ticket) return null;

  const isOwner = ticket.reporterId === currentUser.id;

  const handleAdminSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const { ticket: updated } = await api.updateTicket(ticket.id, {
        status,
        urgency,
        assignee: assignee.trim(),
        technicianNote: technicianNote.trim(),
      });
      onUpdated(updated);
    } catch (err: unknown) {
      setError((err as Error).message || 'ไม่สามารถบันทึกการเปลี่ยนแปลงได้');
    } finally {
      setSaving(false);
    }
  };

  const handleRate = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const { ticket: updated } = await api.updateTicket(ticket.id, {
        action: 'rate',
        rating,
        ratingComment: ratingComment.trim(),
      });
      onUpdated(updated);
    } catch (err: unknown) {
      setError((err as Error).message || 'ไม่สามารถบันทึกคะแนนได้');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl p-6 shadow-2xl"
        style={{
          background: 'var(--theme-surface-solid)',
          border: '1px solid var(--theme-border-strong)',
          color: 'var(--theme-text)',
        }}
      >
        <div className="flex items-start justify-between gap-4 pb-4" style={{ borderBottom: '1px solid var(--theme-border)' }}>
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs" style={{ color: 'var(--theme-text-muted)' }}>
              <span className="font-mono font-semibold tabular-nums" style={{ color: 'var(--theme-accent)' }}>
                {ticket.ticketCode}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold" style={{ color: STATUS_COLORS[ticket.status] }}>
                {STATUS_LABELS[ticket.status]}
              </span>
              <span aria-hidden="true">·</span>
              <span style={{ color: URGENCY_COLORS[ticket.urgency] }}>
                ความเร่งด่วน: {URGENCY_LABELS[ticket.urgency]}
              </span>
            </div>
            <h2 className="mt-1.5 text-xl font-bold">{ticket.title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 opacity-70 hover:opacity-100 cursor-pointer"
            aria-label="ปิด"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 text-xs">
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 shrink-0 opacity-60" />
            <span>ผู้แจ้ง: {ticket.reporterName}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 opacity-60" />
            <span>สถานที่: {ticket.location}</span>
          </div>
          <div className="flex items-center gap-2">
            <Phone className="h-4 w-4 shrink-0 opacity-60" />
            <span>ติดต่อ: {ticket.contactPhone || '-'}</span>
          </div>
          <div className="flex items-center gap-2 tabular-nums">
            <Clock className="h-4 w-4 shrink-0 opacity-60" />
            <span>แจ้งเมื่อ: {new Date(ticket.createdAt).toLocaleString('th-TH')}</span>
          </div>
        </div>

        <div className="mt-4 rounded-xl p-4 text-sm leading-relaxed" style={{ background: 'var(--theme-surface-alt)' }}>
          <p className="text-xs font-medium mb-1" style={{ color: 'var(--theme-text-muted)' }}>
            หมวดหมู่: {ticket.category}
          </p>
          <p className="whitespace-pre-wrap">{ticket.description}</p>
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        {/* Admin Update Form */}
        {isAdmin && (
          <form
            onSubmit={handleAdminSave}
            className="mt-5 space-y-3 rounded-xl p-4"
            style={{ border: '1px solid var(--theme-border-strong)' }}
          >
            <h3 className="text-sm font-semibold">จัดการสถานะ (สำหรับผู้ดูแลระบบ)</h3>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium">สถานะงาน</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as TicketStatus)}
                  className="theme-input w-full rounded-lg px-3 py-2 text-sm"
                >
                  {(Object.keys(STATUS_LABELS) as TicketStatus[]).map((s) => (
                    <option key={s} value={s}>
                      {STATUS_LABELS[s]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">ความเร่งด่วน</label>
                <select
                  value={urgency}
                  onChange={(e) => setUrgency(e.target.value as TicketUrgency)}
                  className="theme-input w-full rounded-lg px-3 py-2 text-sm"
                >
                  {(Object.keys(URGENCY_LABELS) as TicketUrgency[]).map((u) => (
                    <option key={u} value={u}>
                      {URGENCY_LABELS[u]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">ช่างผู้รับผิดชอบ</label>
                <input
                  type="text"
                  value={assignee}
                  onChange={(e) => setAssignee(e.target.value)}
                  placeholder="ชื่อช่าง"
                  className="theme-input w-full rounded-lg px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">หมายเหตุจากช่าง / แอดมิน</label>
              <textarea
                rows={2}
                value={technicianNote}
                onChange={(e) => setTechnicianNote(e.target.value)}
                placeholder="บันทึกการซ่อม อะไหล่ที่เปลี่ยน หรือกำหนดเสร็จ"
                className="theme-input w-full resize-none rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => onRequestDelete(ticket)}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-500/10 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>ลบใบแจ้งซ่อม</span>
              </button>
              <button
                type="submit"
                disabled={saving}
                className="theme-btn-primary rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                {saving ? 'กำลังบันทึก...' : 'บันทึกการอัปเดต'}
              </button>
            </div>
          </form>
        )}

        {/* Technician summary for regular users */}
        {!isAdmin && (ticket.assignee || ticket.technicianNote) && (
          <div
            className="mt-4 rounded-xl p-4 text-xs space-y-1"
            style={{ border: '1px solid var(--theme-border)' }}
          >
            <p className="font-semibold">ความคืบหน้าจากทีมช่าง</p>
            {ticket.assignee && <p>ผู้รับผิดชอบ: {ticket.assignee}</p>}
            {ticket.technicianNote && (
              <p style={{ color: 'var(--theme-text-muted)' }}>หมายเหตุ: {ticket.technicianNote}</p>
            )}
          </div>
        )}

        {/* User rating once completed */}
        {!isAdmin && isOwner && ticket.status === 'completed' && (
          <form
            onSubmit={handleRate}
            className="mt-4 rounded-xl p-4 space-y-3"
            style={{ border: '1px solid var(--theme-border)' }}
          >
            <p className="text-sm font-semibold">
              {ticket.rating ? 'คะแนนความพึงพอใจของคุณ' : 'ประเมินความพึงพอใจการซ่อม'}
            </p>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRating(n)}
                  className="p-1 cursor-pointer"
                  aria-label={`ให้คะแนน ${n} ดาว`}
                >
                  <Star
                    className="h-6 w-6"
                    fill={n <= rating ? '#f59e0b' : 'transparent'}
                    stroke={n <= rating ? '#f59e0b' : 'currentColor'}
                  />
                </button>
              ))}
              <span className="ml-2 text-xs tabular-nums" style={{ color: 'var(--theme-text-muted)' }}>
                {rating}/5
              </span>
            </div>
            <input
              type="text"
              value={ratingComment}
              onChange={(e) => setRatingComment(e.target.value)}
              placeholder="ข้อเสนอแนะเพิ่มเติม (ไม่บังคับ)"
              className="theme-input w-full rounded-lg px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={saving}
              className="theme-btn-primary rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer"
            >
              {saving ? 'กำลังบันทึก...' : 'ส่งคะแนนประเมิน'}
            </button>
          </form>
        )}

        {/* Owner cancel pending ticket */}
        {!isAdmin && isOwner && ticket.status === 'pending' && (
          <div className="mt-4 flex justify-end">
            <button
              type="button"
              onClick={() => onRequestCancel(ticket)}
              className="rounded-lg px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-500/10 cursor-pointer"
            >
              ยกเลิกใบแจ้งซ่อมนี้
            </button>
          </div>
        )}

        {/* Timeline History */}
        <div className="mt-6 pt-4" style={{ borderTop: '1px solid var(--theme-border)' }}>
          <h3 className="text-sm font-semibold mb-3">ประวัติการดำเนินการ</h3>
          <ol className="space-y-2.5 text-xs">
            {ticket.history.map((item) => (
              <li
                key={item.id}
                className="flex flex-col gap-0.5 rounded-lg p-3 sm:flex-row sm:items-baseline sm:justify-between"
                style={{ background: 'var(--theme-surface-alt)' }}
              >
                <div>
                  <span className="font-semibold">{item.action}</span>
                  <span className="mx-1.5" style={{ color: 'var(--theme-text-muted)' }}>
                    · {item.by}
                  </span>
                  {item.note && (
                    <p className="mt-0.5" style={{ color: 'var(--theme-text-muted)' }}>
                      {item.note}
                    </p>
                  )}
                </div>
                <span className="shrink-0 tabular-nums" style={{ color: 'var(--theme-text-muted)' }}>
                  {new Date(item.at).toLocaleString('th-TH')}
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
