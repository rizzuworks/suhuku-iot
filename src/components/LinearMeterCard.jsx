import { ArrowDownLeft, ArrowUpRight, Minus } from 'lucide-react';

export default function LinearMeterCard({
  kind, // 'temp' | 'hum'
  title,
  value,
  prevValue,
  unit,
  threshold = 30.0,
}) {
  const isTemp = kind === 'temp';
  const minScale = 0;
  const maxScale = isTemp ? 50 : 100;
  const hasValue = value !== null && Number.isFinite(value);

  const pct = hasValue
    ? Math.max(0, Math.min(100, ((value - minScale) / (maxScale - minScale)) * 100))
    : 0;

  const delta =
    hasValue && prevValue !== null && Number.isFinite(prevValue)
      ? Number((value - prevValue).toFixed(1))
      : null;

  const isOverheat = isTemp && hasValue && value >= threshold;
  const thresholdPct = isTemp
    ? Math.max(0, Math.min(100, ((threshold - minScale) / (maxScale - minScale)) * 100))
    : null;

  let statusText = 'Standby';
  let statusTone = 'neutral';
  if (isTemp) {
    if (!hasValue) {
      statusText = `Ambang ${threshold.toFixed(1).replace('.', ',')} °C`;
      statusTone = 'neutral';
    } else if (isOverheat) {
      statusText = 'Overheat';
      statusTone = 'danger';
    } else {
      statusText = 'Normal';
      statusTone = 'ok';
    }
  } else {
    if (!hasValue) {
      statusText = 'Ideal 40–70%';
      statusTone = 'neutral';
    } else if (value < 40) {
      statusText = 'Kering';
      statusTone = 'warn';
    } else if (value > 70) {
      statusText = 'Lembab Tinggi';
      statusTone = 'warn';
    } else {
      statusText = 'Ideal';
      statusTone = 'ok';
    }
  }

  const badgeStyle =
    statusTone === 'danger'
      ? 'bg-[var(--status-danger-soft)] text-[var(--status-danger)]'
      : statusTone === 'ok'
        ? 'bg-[var(--status-ok-soft)] text-[var(--status-ok)]'
        : statusTone === 'warn'
          ? 'bg-[var(--status-warn-soft)] text-[var(--status-warn)]'
          : 'bg-[var(--bg-well)] text-[var(--muted)]';

  let deltaStyle = 'bg-[var(--bg-well)] text-[var(--muted)]';
  if (delta !== null && delta !== 0) {
    if (isTemp) {
      deltaStyle =
        delta > 0
          ? 'bg-[var(--status-danger-soft)] text-[var(--status-danger)]'
          : 'bg-[var(--status-ok-soft)] text-[var(--status-ok)]';
    } else if (delta > 0) {
      deltaStyle =
        value > 70
          ? 'bg-[var(--status-warn-soft)] text-[var(--status-warn)]'
          : 'bg-[var(--status-ok-soft)] text-[var(--status-ok)]';
    } else {
      deltaStyle =
        value < 40
          ? 'bg-[var(--status-warn-soft)] text-[var(--status-warn)]'
          : value > 70
            ? 'bg-[var(--status-ok-soft)] text-[var(--status-ok)]'
            : 'bg-[var(--chart-temp-fill)] text-[var(--chart-temp)]';
    }
  }

  const majorTicks = isTemp ? [0, 10, 20, 30, 40, 50] : [0, 20, 40, 60, 80, 100];
  const minorTickCount = 25;

  return (
    <article
      className={`bento-tile flex h-full flex-col justify-between p-5 sm:p-6 ${
        isOverheat ? 'border-t-2 border-t-[var(--status-danger)]' : ''
      }`}
    >
      {/* Header: Clean Title + Quiet Sharp Status Tag */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-baseline gap-2">
          <h2 className="text-[16px] font-medium tracking-[-0.015em] text-[var(--ink)]">
            {title}
          </h2>
          <span className="font-mono-tabular text-[11px] text-[var(--muted)]">DHT11</span>
        </div>

        <span
          className={`font-mono-tabular inline-flex items-center px-2.5 py-1 text-[12px] font-medium ${badgeStyle}`}
        >
          {statusText}
        </span>
      </div>

      {/* Main Numerical Readout */}
      <div className="my-5 flex items-baseline justify-between gap-3">
        <div className="flex items-baseline gap-2">
          <span
            className="font-mono-tabular text-[44px] sm:text-[52px] font-medium leading-none tracking-[-0.04em]"
            style={{ color: isOverheat ? 'var(--status-danger)' : 'var(--ink)' }}
          >
            {hasValue ? value.toFixed(1) : '--.-'}
          </span>
          <span className="font-mono-tabular text-[17px] font-medium text-[var(--muted)]">
            {unit}
          </span>
        </div>

        {delta !== null && (
          <span
            aria-label={
              delta > 0
                ? `Naik ${Math.abs(delta).toFixed(1)}`
                : delta < 0
                  ? `Turun ${Math.abs(delta).toFixed(1)}`
                  : 'Tetap 0.0'
            }
            className={`font-mono-tabular transition-smooth inline-flex items-center gap-1 px-2.5 py-1 text-[12px] font-medium ${deltaStyle}`}
          >
            {delta > 0 ? (
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : delta < 0 ? (
              <ArrowDownLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <Minus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>{Math.abs(delta).toFixed(1)}</span>
          </span>
        )}
      </div>

      {/* Calibrated Linear Millimeter Scale (Sharp 0px Well) */}
      <div className="bento-well border border-[var(--hairline)] p-3.5">
        <div className="mb-2 flex items-center justify-between font-mono-tabular text-[11px] text-[var(--muted)]">
          <span>{isTemp ? '0–50 °C' : '0–100 % RH'}</span>
          {isTemp ? (
            <span className="text-[var(--accent)] font-medium">
              Pin {threshold.toFixed(1)} °C
            </span>
          ) : (
            <span>Ideal 40–70%</span>
          )}
        </div>

        <div className="relative h-8 border border-[var(--hairline-strong)] bg-[var(--bg-plate)] overflow-hidden">
          {isTemp ? (
            <div
              className="hazard-hatch absolute inset-y-0 right-0 border-l border-[var(--accent)]"
              style={{ left: `${thresholdPct}%` }}
              aria-hidden="true"
            />
          ) : (
            <div
              className="absolute inset-y-0 border-x border-[var(--status-ok)]/35 bg-[var(--status-ok-soft)]"
              style={{ left: '40%', width: '30%' }}
              aria-hidden="true"
            />
          )}

          <div
            className="absolute inset-y-0 left-0 transition-[width,background-color] duration-[450ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              width: `${pct}%`,
              backgroundColor: isOverheat
                ? 'var(--status-danger)'
                : isTemp
                  ? 'var(--ink)'
                  : 'var(--status-ok)',
              opacity: hasValue ? (isTemp ? 0.88 : 0.78) : 0,
            }}
          />

          <div
            className="pointer-events-none absolute inset-0 flex justify-between px-[1px]"
            aria-hidden="true"
          >
            {Array.from({ length: minorTickCount + 1 }).map((_, idx) => {
              const isMajor = idx % 5 === 0;
              return (
                <div key={idx} className="h-full flex flex-col justify-end">
                  <span
                    className="block w-[1px] bg-[var(--ink)]"
                    style={{
                      height: isMajor ? '9px' : '4px',
                      opacity: isMajor ? 0.34 : 0.14,
                    }}
                  />
                </div>
              );
            })}
          </div>

          {isTemp && (
            <div
              className="pointer-events-none absolute inset-y-0 w-[2px] bg-[var(--accent)]"
              style={{ left: `calc(${thresholdPct}% - 1px)` }}
              aria-hidden="true"
            />
          )}
        </div>

        <div className="mt-1.5 flex justify-between font-mono-tabular text-[11px] text-[var(--muted)]">
          {majorTicks.map((tick) => (
            <span key={tick}>
              {tick}
              {isTemp ? '°' : '%'}
            </span>
          ))}
        </div>
      </div>
    </article>
  );
}
