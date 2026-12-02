import { BellOff, BellRing, Cpu, Hand, Lock } from 'lucide-react';

export default function ActuatorControlBank({
  mode,
  relay,
  alarm,
  pendingCommand,
  onPublishMode,
  onPublishRelay,
  onPublishBuzzer,
}) {
  const isAuto = mode === 'AUTO';
  const isRelayOn = relay === 'ON';
  const isAlarmOn = alarm === 'AKTIF';

  return (
    <article className="bento-tile flex h-full flex-col justify-between p-5 sm:p-6">
      <div>
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[16px] font-medium tracking-[-0.015em] text-[var(--ink)]">
            Kendali &amp; Aktuator
          </h2>
          <span
            className={`font-mono-tabular transition-smooth inline-flex items-center gap-1.5 px-2.5 py-1 text-[12px] font-medium ${
              isAuto
                ? 'bg-[var(--status-ok-soft)] text-[var(--status-ok)]'
                : 'bg-[var(--accent-soft)] text-[var(--accent)]'
            }`}
          >
            <span
              className="h-1.5 w-1.5"
              style={{
                backgroundColor: isAuto ? 'var(--status-ok)' : 'var(--accent)',
              }}
            />
            {mode}
          </span>
        </div>

        {/* Mode Segmented Bar */}
        <div
          className="mt-4 grid grid-cols-2 gap-[1px] border border-[var(--hairline-strong)] bg-[var(--hairline-strong)]"
          role="group"
          aria-label="Pilih Mode Operasi"
        >
          <button
            type="button"
            onClick={() => onPublishMode('AUTO')}
            aria-pressed={isAuto}
            className={`btn-tactile min-h-[40px] px-3 text-[13px] ${
              isAuto
                ? 'bg-[var(--ink)] text-[var(--bg-plate)]'
                : 'bg-[var(--bg-well)] text-[var(--muted)] hover:text-[var(--ink)]'
            }`}
          >
            <Cpu className="h-3.5 w-3.5 shrink-0" />
            <span>AUTO</span>
          </button>
          <button
            type="button"
            onClick={() => onPublishMode('MANUAL')}
            aria-pressed={!isAuto}
            className={`btn-tactile min-h-[40px] px-3 text-[13px] ${
              !isAuto
                ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                : 'bg-[var(--bg-well)] text-[var(--muted)] hover:text-[var(--ink)]'
            }`}
          >
            <Hand className="h-3.5 w-3.5 shrink-0" />
            <span>MANUAL</span>
          </button>
        </div>

        {/* Actuator Hardware Status Cells */}
        <div className="mt-3.5 grid grid-cols-2 gap-[1px] border border-[var(--hairline)] bg-[var(--hairline)]">
          <div
            className={`transition-smooth flex items-center gap-3 p-3 ${
              isRelayOn ? 'bg-[var(--status-ok-soft)]' : 'bg-[var(--bg-well)]'
            }`}
          >
            <div className="transition-smooth flex h-9 w-9 shrink-0 items-center justify-center border border-[var(--hairline)] bg-[var(--bg-plate)]">
              <svg
                viewBox="0 0 24 24"
                className={`h-6 w-6 transition-colors duration-[350ms] ${
                  isRelayOn ? 'text-[var(--status-ok)]' : 'text-[var(--muted)]'
                }`}
                aria-hidden="true"
              >
                <circle
                  cx="12"
                  cy="12"
                  r="10.5"
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity="0.32"
                  strokeWidth="1.25"
                />
                <g
                  className={isRelayOn ? 'animate-rotor' : ''}
                  style={{ transformOrigin: '12px 12px' }}
                  fill="currentColor"
                >
                  <path d="M12 10.4 C10.2 8.0 10.1 4.6 12 3.8 C13.9 4.6 13.8 8.0 12 10.4 Z" />
                  <path
                    d="M12 10.4 C10.2 8.0 10.1 4.6 12 3.8 C13.9 4.6 13.8 8.0 12 10.4 Z"
                    transform="rotate(120 12 12)"
                  />
                  <path
                    d="M12 10.4 C10.2 8.0 10.1 4.6 12 3.8 C13.9 4.6 13.8 8.0 12 10.4 Z"
                    transform="rotate(240 12 12)"
                  />
                </g>
              </svg>
            </div>
            <div className="min-w-0">
              <span className="font-mono-tabular block text-[11px] text-[var(--muted)]">
                Kipas D1
              </span>
              <strong className="block truncate text-[13px] font-medium text-[var(--ink)]">
                {isRelayOn ? 'BERPUTAR (ON)' : 'DIAM (OFF)'}
              </strong>
            </div>
          </div>

          <div
            className={`transition-smooth flex items-center gap-3 p-3 ${
              isAlarmOn ? 'bg-[var(--status-danger-soft)]' : 'bg-[var(--bg-well)]'
            }`}
          >
            <div className="transition-smooth flex h-9 w-9 shrink-0 items-center justify-center border border-[var(--hairline)] bg-[var(--bg-plate)]">
              {isAlarmOn ? (
                <BellRing
                  className="h-[18px] w-[18px] animate-bell-ring text-[var(--status-danger)]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              ) : (
                <BellOff
                  className="h-[18px] w-[18px] text-[var(--muted)]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              )}
            </div>
            <div className="min-w-0">
              <span className="font-mono-tabular block text-[11px] text-[var(--muted)]">
                Buzzer D2
              </span>
              <strong className="block truncate text-[13px] font-medium text-[var(--ink)]">
                {isAlarmOn ? 'BERBUNYI (AKTIF)' : 'DIAM (MATI)'}
              </strong>
            </div>
          </div>
        </div>
      </div>

      {/* Manual Relay & Buzzer Buttons */}
      <div className="mt-4">
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={isAuto}
            onClick={() => onPublishRelay('ON')}
            className={`btn-tactile border px-3 text-[13px] font-mono-tabular ${
              isRelayOn
                ? 'border-[var(--status-ok)] bg-[var(--status-ok)] text-white'
                : 'border-[var(--hairline-strong)] bg-[var(--bg-well)] text-[var(--ink)]'
            }`}
          >
            <span
              className="h-2 w-2"
              style={{
                backgroundColor: isRelayOn ? '#FFFFFF' : 'var(--status-ok)',
              }}
            />
            RELAY: ON
          </button>

          <button
            type="button"
            disabled={isAuto}
            onClick={() => onPublishRelay('OFF')}
            className={`btn-tactile border px-3 text-[13px] font-mono-tabular ${
              !isRelayOn
                ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--bg-plate)]'
                : 'border-[var(--hairline-strong)] bg-[var(--bg-well)] text-[var(--ink)]'
            }`}
          >
            <span
              className="h-2 w-2"
              style={{
                backgroundColor: !isRelayOn ? 'var(--accent)' : 'var(--muted)',
              }}
            />
            RELAY: OFF
          </button>
        </div>

        <div className="mt-2.5 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={isAuto}
            onClick={() => onPublishBuzzer('ON')}
            className={`btn-tactile border px-3 text-[13px] font-mono-tabular ${
              isAlarmOn
                ? 'border-[var(--status-danger)] bg-[var(--status-danger)] text-white'
                : 'border-[var(--hairline-strong)] bg-[var(--bg-well)] text-[var(--ink)]'
            }`}
          >
            <span
              className="h-2 w-2"
              style={{
                backgroundColor: isAlarmOn ? '#FFFFFF' : 'var(--status-danger)',
              }}
            />
            BUZZER: ON
          </button>

          <button
            type="button"
            disabled={isAuto}
            onClick={() => onPublishBuzzer('OFF')}
            className={`btn-tactile border px-3 text-[13px] font-mono-tabular ${
              !isAlarmOn
                ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--bg-plate)]'
                : 'border-[var(--hairline-strong)] bg-[var(--bg-well)] text-[var(--ink)]'
            }`}
          >
            <span
              className="h-2 w-2"
              style={{
                backgroundColor: !isAlarmOn ? 'var(--accent)' : 'var(--muted)',
              }}
            />
            BUZZER: OFF
          </button>
        </div>

        <p className="mt-2.5 flex items-center gap-1.5 text-[12px] text-[var(--muted)]">
          {!pendingCommand && isAuto && <Lock className="h-3.5 w-3.5 shrink-0" />}
          <span>
            {pendingCommand
              ? `Menunggu konfirmasi status dari Wemos (${pendingCommand})...`
              : isAuto
                ? 'Terkunci di mode AUTO. Alihkan ke MANUAL untuk mengatur kipas & buzzer.'
                : 'Kendali manual aktif untuk mengatur kipas (D1) dan buzzer (D2).'}
          </span>
        </p>
      </div>
    </article>
  );
}
