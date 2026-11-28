import { X } from 'lucide-react';

export default function ToastStack({ toasts, onDismiss }) {
  if (!toasts || toasts.length === 0) return null;

  const borderTone = (tone) => {
    if (tone === 'success') return 'border-l-[var(--status-ok)]';
    if (tone === 'warn') return 'border-l-[var(--status-warn)]';
    if (tone === 'danger') return 'border-l-[var(--status-danger)]';
    return 'border-l-[var(--accent)]';
  };

  return (
    <div
      className="fixed bottom-[72px] right-4 z-40 flex max-w-[340px] flex-col gap-2"
      aria-live="polite"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`animate-toast-enter flex items-center justify-between gap-3 border border-[var(--hairline-strong)] border-l-4 ${borderTone(
            t.tone
          )} bg-[var(--bg-plate)] px-3.5 py-2.5 text-[13px] text-[var(--ink)]`}
        >
          <span>{t.message}</span>
          <button
            type="button"
            onClick={() => onDismiss(t.id)}
            aria-label="Tutup notifikasi"
            className="focus-ring p-1 text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
