import { AlertTriangle, X } from 'lucide-react';
import type { ConfirmDialogState } from '../types';

interface ConfirmModalProps {
  dialog: ConfirmDialogState | null;
  busy?: boolean;
  onClose: () => void;
}

export function ConfirmModal({ dialog, busy = false, onClose }: ConfirmModalProps) {
  if (!dialog) return null;

  const isDanger = dialog.tone === 'danger';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div
        className="w-full max-w-md rounded-2xl p-6 shadow-2xl"
        style={{
          background: 'var(--theme-surface-solid)',
          border: '1px solid var(--theme-border-strong)',
          color: 'var(--theme-text)',
        }}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div
              className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
              style={{
                background: isDanger ? 'rgba(220,38,38,0.12)' : 'var(--theme-accent-soft)',
                color: isDanger ? '#dc2626' : 'var(--theme-accent)',
              }}
            >
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h3 id="confirm-dialog-title" className="text-base font-semibold">
                {dialog.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed" style={{ color: 'var(--theme-text-muted)' }}>
                {dialog.description}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="rounded-lg p-1 transition-colors hover:opacity-70 cursor-pointer"
            aria-label="ปิดหน้าต่าง"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="theme-btn-ghost rounded-lg px-4 py-2 text-sm font-medium whitespace-nowrap cursor-pointer"
          >
            {dialog.cancelLabel || 'ยกเลิก'}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void dialog.onConfirm()}
            className="rounded-lg px-4 py-2 text-sm font-medium whitespace-nowrap transition-opacity hover:opacity-90 disabled:opacity-60 cursor-pointer"
            style={{
              background: isDanger ? '#dc2626' : 'var(--theme-accent)',
              color: isDanger ? '#ffffff' : 'var(--theme-accent-contrast)',
            }}
          >
            {busy ? 'กำลังดำเนินการ...' : dialog.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
