import { Play } from 'lucide-react';
import { getSimPresets } from '../constants/suhukuData';

export default function SimulatorWorkbench({
  simState,
  threshold,
  onTempChange,
  onHumChange,
  onApplyPreset,
  onToggleDrift,
  onTriggerSample,
}) {
  const simPresets = getSimPresets(threshold);

  return (
    <section
      aria-label="Simulator perangkat Wemos D1 Mini"
      className="bento-tile flex h-full flex-col justify-between p-5 sm:p-6"
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 bg-[var(--accent)]" />
            <h2 className="text-[16px] font-medium tracking-[-0.015em] text-[var(--ink)]">
              Simulator Wemos
            </h2>
          </div>
          <span className="font-mono-tabular bg-[var(--accent-soft)] px-2.5 py-1 text-[11.5px] font-medium text-[var(--accent)]">
            Interval 5 dtk
          </span>
        </div>

        {/* Dual Faders in Sharp Bordered Wells */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="bento-well border border-[var(--hairline)] p-3.5">
            <div className="mb-2.5 flex items-baseline justify-between gap-2">
              <label
                htmlFor="simTempFader"
                className="text-[13px] font-medium text-[var(--ink)]"
              >
                Suhu Uji
              </label>
              <strong className="font-mono-tabular text-[15px] font-medium text-[var(--ink)]">
                {simState.temp.toFixed(1)} °C
              </strong>
            </div>
            <input
              id="simTempFader"
              type="range"
              min="15"
              max="45"
              step="0.1"
              value={simState.temp}
              onChange={(e) => onTempChange(parseFloat(e.target.value))}
              className="hardware-fader"
            />
            <div className="mt-1.5 flex justify-between font-mono-tabular text-[11px] text-[var(--muted)]">
              <span>15°</span>
              <span className="text-[var(--accent)]">Ambang {threshold.toFixed(1)}°</span>
              <span>45°</span>
            </div>
          </div>

          <div className="bento-well border border-[var(--hairline)] p-3.5">
            <div className="mb-2.5 flex items-baseline justify-between gap-2">
              <label
                htmlFor="simHumFader"
                className="text-[13px] font-medium text-[var(--ink)]"
              >
                Kelembaban Uji
              </label>
              <strong className="font-mono-tabular text-[15px] font-medium text-[var(--ink)]">
                {simState.hum.toFixed(1)} %
              </strong>
            </div>
            <input
              id="simHumFader"
              type="range"
              min="20"
              max="90"
              step="0.5"
              value={simState.hum}
              onChange={(e) => onHumChange(parseFloat(e.target.value))}
              className="hardware-fader"
            />
            <div className="mt-1.5 flex justify-between font-mono-tabular text-[11px] text-[var(--muted)]">
              <span>20%</span>
              <span>Ideal 40–70%</span>
              <span>90%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Sharp Scenario Chips */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {simPresets.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => onApplyPreset(preset.temp, preset.hum)}
            className={`btn-tactile min-h-[34px] border px-3 text-[12px] font-mono-tabular ${
              preset.tone === 'danger'
                ? 'border-[var(--status-danger)] bg-[var(--status-danger-soft)] text-[var(--status-danger)] hover:bg-[var(--status-danger)] hover:text-white'
                : 'border-[var(--hairline-strong)] bg-[var(--bg-well)] text-[var(--ink)] hover:bg-[var(--bg-well-deep)]'
            }`}
          >
            {preset.label} ({preset.temp.toFixed(1).replace('.', ',')} °C)
          </button>
        ))}

        <button
          type="button"
          onClick={onTriggerSample}
          className="btn-tactile min-h-[34px] border border-[var(--hairline-strong)] bg-[var(--bg-well)] px-3 text-[12px] text-[var(--ink)] hover:bg-[var(--bg-well-deep)]"
        >
          <Play className="h-3 w-3" />
          <span>Kirim Sampel</span>
        </button>

        <button
          type="button"
          onClick={onToggleDrift}
          aria-pressed={simState.autoDrift}
          className={`btn-tactile min-h-[34px] border px-3 text-[12px] font-mono-tabular ${
            simState.autoDrift
              ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--bg-plate)]'
              : 'border-[var(--hairline-strong)] bg-[var(--bg-well)] text-[var(--muted)]'
          }`}
        >
          Auto-Drift: {simState.autoDrift ? 'ON' : 'OFF'}
        </button>
      </div>
    </section>
  );
}
