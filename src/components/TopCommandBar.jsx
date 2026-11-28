import { SlidersHorizontal, Sun, Moon, Volume2, VolumeX } from 'lucide-react';

export default function TopCommandBar({
  sourceMode,
  onSourceModeChange,
  connStatus,
  connLabel,
  audioEnabled,
  onToggleAudio,
  grade,
  onToggleGrade,
  onOpenSettings,
}) {
  const liveDotColor =
    connStatus === 'connected'
      ? 'var(--status-ok)'
      : connStatus === 'connecting'
        ? 'var(--status-warn)'
        : connStatus === 'disconnected'
          ? 'var(--status-danger)'
          : 'var(--muted)';

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--hairline-strong)] bg-[var(--bg-chassis)]">
      <div className="mx-auto max-w-[1320px] px-3 sm:px-4 lg:px-8">
        <div className="flex h-14 items-stretch justify-between border-x border-[var(--hairline-strong)] bg-[var(--bg-plate)]">
          {/* Left: Sharp Geometric Mark + Brand */}
          <div className="flex items-center gap-2 px-2 sm:px-5 min-w-0">
            <div
              className="flex h-6 w-6 sm:h-7 sm:w-7 shrink-0 items-center justify-center bg-[var(--ink)] text-[var(--bg-plate)]"
              aria-hidden="true"
            >
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 sm:h-4 sm:w-4" fill="none">
                <rect x="3" y="5" width="18" height="3" fill="currentColor" fillOpacity="0.3" />
                <rect x="3" y="5" width="11" height="3" fill="#D94315" />
                <rect x="4.5" y="12.5" width="7" height="7" stroke="currentColor" strokeWidth="1.9" />
                <rect x="7" y="15" width="2" height="2" fill="#D94315" />
                <path d="M14 14.5h7M14 18h4.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="square" />
              </svg>
            </div>
            <span className="whitespace-nowrap text-[13.5px] sm:text-[15px] font-medium tracking-[-0.02em] text-[var(--ink)]">
              Suhuku-IoT
            </span>
          </div>

          {/* Right: Sharp Flush Divided Controls */}
          <div className="flex shrink-0 items-stretch divide-x divide-[var(--hairline-strong)] border-l border-[var(--hairline-strong)]">
            <div
              className="flex items-stretch divide-x divide-[var(--hairline-strong)]"
              role="group"
              aria-label="Sumber data telemetri"
            >
              <button
                type="button"
                onClick={() => onSourceModeChange('live')}
                title={`Mode Live MQTT (${connLabel})`}
                className={`focus-ring transition-smooth inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-4 text-[11px] sm:text-[12px] font-medium cursor-pointer ${
                  sourceMode === 'live'
                    ? 'bg-[var(--ink)] text-[var(--bg-plate)]'
                    : 'bg-[var(--bg-plate)] text-[var(--muted)] hover:bg-[var(--bg-well)] hover:text-[var(--ink)]'
                }`}
              >
                <span
                  className="h-1.5 w-1.5 sm:h-2 sm:w-2 shrink-0"
                  style={{
                    backgroundColor:
                      sourceMode === 'live' ? liveDotColor : 'var(--muted)',
                  }}
                />
                <span>Live</span>
              </button>
              <button
                type="button"
                onClick={() => onSourceModeChange('sim')}
                title="Simulasi lokal perangkat Wemos D1 Mini"
                className={`focus-ring transition-smooth inline-flex items-center px-2 sm:px-4 text-[11px] sm:text-[12px] font-medium cursor-pointer ${
                  sourceMode === 'sim'
                    ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                    : 'bg-[var(--bg-plate)] text-[var(--muted)] hover:bg-[var(--bg-well)] hover:text-[var(--ink)]'
                }`}
              >
                Simulasi
              </button>
            </div>

            <button
              type="button"
              onClick={onToggleAudio}
              aria-label={
                audioEnabled
                  ? 'Matikan suara alarm browser'
                  : 'Aktifkan suara alarm browser'
              }
              aria-pressed={audioEnabled}
              title={
                audioEnabled
                  ? 'Suara Alarm 2.500 Hz: Aktif'
                  : 'Suara Alarm 2.500 Hz: Nonaktif'
              }
              className={`focus-ring transition-smooth flex w-8.5 sm:w-12 items-center justify-center cursor-pointer ${
                audioEnabled
                  ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'bg-[var(--bg-plate)] text-[var(--ink)] hover:bg-[var(--bg-well)]'
              }`}
            >
              {audioEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={onToggleGrade}
              aria-label={
                grade === 'paper'
                  ? 'Ubah tampilan ke mode Carbon gelap'
                  : 'Ubah tampilan ke mode Paper terang'
              }
              title={grade === 'paper' ? 'Mode: Paper' : 'Mode: Carbon'}
              className="focus-ring transition-smooth flex w-8.5 sm:w-12 items-center justify-center bg-[var(--bg-plate)] text-[var(--ink)] hover:bg-[var(--bg-well)] cursor-pointer"
            >
              {grade === 'paper' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Buka pengaturan broker MQTT dan ambang suhu"
              title="Pengaturan Broker MQTT"
              className="focus-ring transition-smooth flex w-8.5 sm:w-12 items-center justify-center bg-[var(--bg-plate)] text-[var(--ink)] hover:bg-[var(--bg-well)] cursor-pointer"
            >
              <SlidersHorizontal className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
