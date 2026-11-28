import { AlertTriangle } from 'lucide-react';

export default function OverheatAlertBar({
  visible,
  suhu,
  threshold,
  mode,
  onSwitchManual,
}) {
  if (!visible) return null;

  const isAuto = mode === 'AUTO';
  const tempDisplay =
    suhu !== null && Number.isFinite(suhu)
      ? `${suhu.toFixed(1).replace('.', ',')} °C`
      : `>= ${threshold.toFixed(1).replace('.', ',')} °C`;

  return (
    <div className="bento-tile animate-alert-enter">
      <div
        role="alert"
        aria-live="assertive"
        className="flex flex-col gap-3 bg-[var(--status-danger-soft)] border-t-2 border-t-[var(--status-danger)] px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center bg-[var(--status-danger)] text-white">
            <AlertTriangle className="h-4 w-4" />
          </div>
          <p className="text-[13.5px] text-[var(--ink)]">
            <strong className="font-medium">
              Peringatan Overheat (<span className="font-mono-tabular">{tempDisplay}</span>)
            </strong>{' '}
            <span className="text-[var(--muted)]">
              {isAuto
                ? `— Kipas (D1) aktif ON & Buzzer (D2) berbunyi di atas ambang ${threshold.toFixed(1).replace('.', ',')} °C.`
                : '— Mode MANUAL aktif; Buzzer dinonaktifkan dan relay dikendalikan operator.'}
            </span>
          </p>
        </div>

        {isAuto && (
          <button
            type="button"
            onClick={onSwitchManual}
            className="btn-tactile min-h-[36px] shrink-0 bg-[var(--status-danger)] px-4 text-[12.5px] text-white hover:opacity-95"
          >
            Alihkan ke MANUAL
          </button>
        )}
      </div>
    </div>
  );
}
