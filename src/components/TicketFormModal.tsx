import { useState, type FormEvent } from 'react';
import { Send, X } from 'lucide-react';
import { api } from '../lib/api';
import { REPAIR_CATEGORIES, URGENCY_LABELS, type RepairTicket, type TicketUrgency } from '../types';

interface TicketFormModalProps {
  open: boolean;
  defaultPhone?: string;
  hasLinkedSheet: boolean;
  onClose: () => void;
  onCreated: (ticket: RepairTicket, autoAppendSheet: boolean) => void;
}

export function TicketFormModal({
  open,
  defaultPhone = '',
  hasLinkedSheet,
  onClose,
  onCreated,
}: TicketFormModalProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<string>(REPAIR_CATEGORIES[0]);
  const [location, setLocation] = useState('');
  const [urgency, setUrgency] = useState<TicketUrgency>('normal');
  const [contactPhone, setContactPhone] = useState(defaultPhone);
  const [description, setDescription] = useState('');
  const [syncToSheet, setSyncToSheet] = useState(hasLinkedSheet);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const { ticket } = await api.createTicket({
        title: title.trim(),
        category,
        location: location.trim(),
        urgency,
        description: description.trim(),
        contactPhone: contactPhone.trim(),
      });
      onCreated(ticket, hasLinkedSheet && syncToSheet);
      setTitle('');
      setLocation('');
      setDescription('');
      setUrgency('normal');
      onClose();
    } catch (err: unknown) {
      setError((err as Error).message || 'ไม่สามารถส่งใบแจ้งซ่อมได้');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-2xl p-6 shadow-2xl"
        style={{
          background: 'var(--theme-surface-solid)',
          border: '1px solid var(--theme-border-strong)',
          color: 'var(--theme-text)',
        }}
      >
        <div className="flex items-start justify-between gap-4 pb-4" style={{ borderBottom: '1px solid var(--theme-border)' }}>
          <div>
            <h2 className="text-lg font-bold">แจ้งซ่อมออนไลน์</h2>
            <p className="mt-0.5 text-xs" style={{ color: 'var(--theme-text-muted)' }}>
              ระบุรายละเอียดและสถานที่ให้ชัดเจนเพื่อให้ทีมช่างเข้าดำเนินการได้รวดเร็ว
            </p>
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

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {error && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium">หัวข้อปัญหา *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="เช่น เครื่องปรับอากาศไม่เย็น, โปรเจกเตอร์เปิดไม่ติด"
              className="theme-input w-full rounded-lg px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium">หมวดหมู่ *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="theme-input w-full rounded-lg px-3 py-2.5 text-sm"
              >
                {REPAIR_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">ระดับความเร่งด่วน *</label>
              <select
                value={urgency}
                onChange={(e) => setUrgency(e.target.value as TicketUrgency)}
                className="theme-input w-full rounded-lg px-3 py-2.5 text-sm"
              >
                {(Object.keys(URGENCY_LABELS) as TicketUrgency[]).map((key) => (
                  <option key={key} value={key}>
                    {URGENCY_LABELS[key]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium">อาคาร / ห้อง / สถานที่ *</label>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="เช่น อาคาร 2 ห้อง 204"
                className="theme-input w-full rounded-lg px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">เบอร์โทรติดต่อกลับ</label>
              <input
                type="tel"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="08x-xxx-xxxx"
                className="theme-input w-full rounded-lg px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">รายละเอียดอาการเสีย *</label>
            <textarea
              required
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="อธิบายอาการที่พบ ช่วงเวลาที่เกิดปัญหา หรือหมายเลขครุภัณฑ์ (ถ้ามี)"
              className="theme-input w-full resize-none rounded-lg px-3.5 py-2.5 text-sm"
            />
          </div>

          {hasLinkedSheet && (
            <label
              className="flex cursor-pointer items-center gap-2.5 rounded-lg p-3 text-xs"
              style={{ background: 'var(--theme-surface-alt)', border: '1px solid var(--theme-border)' }}
            >
              <input
                type="checkbox"
                checked={syncToSheet}
                onChange={(e) => setSyncToSheet(e.target.checked)}
                className="h-4 w-4 accent-[var(--theme-accent)]"
              />
              <span>บันทึกรายการนี้เพิ่มต่อท้ายลงไฟล์ Google Sheets ที่เชื่อมต่ออยู่ทันที</span>
            </label>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="theme-btn-ghost rounded-lg px-4 py-2 text-sm font-medium cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="theme-btn-primary inline-flex items-center gap-2 rounded-lg px-5 py-2 text-sm font-semibold disabled:opacity-60 cursor-pointer"
            >
              <Send className="h-4 w-4" />
              <span>{submitting ? 'กำลังบันทึก...' : 'ส่งใบแจ้งซ่อม'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
