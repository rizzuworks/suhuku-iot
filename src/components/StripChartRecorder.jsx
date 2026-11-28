import { useState } from 'react';
import { ArrowRight, Pause, Play, RotateCcw } from 'lucide-react';

/**
 * Monotone cubic Hermite spline (Fritsch-Carlson) so curves stay smooth
 * without overshooting flat plateaus or sharp drops.
 */
function buildMonotonePath(pts) {
  const n = pts.length;
  if (n === 0) return '';
  if (n === 1) return `M ${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
  if (n === 2) {
    const midX = ((pts[0].x + pts[1].x) / 2).toFixed(1);
    return `M ${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)} C ${midX},${pts[0].y.toFixed(1)} ${midX},${pts[1].y.toFixed(1)} ${pts[1].x.toFixed(1)},${pts[1].y.toFixed(1)}`;
  }

  const dx = [];
  const dy = [];
  const slopes = [];
  for (let i = 0; i < n - 1; i += 1) {
    const ddx = pts[i + 1].x - pts[i].x || 1;
    const ddy = pts[i + 1].y - pts[i].y;
    dx.push(ddx);
    dy.push(ddy);
    slopes.push(ddy / ddx);
  }

  const tangents = new Array(n).fill(0);
  tangents[0] = slopes[0];
  tangents[n - 1] = slopes[n - 2];

  for (let i = 1; i < n - 1; i += 1) {
    const s0 = slopes[i - 1];
    const s1 = slopes[i];
    if (s0 * s1 <= 0) {
      tangents[i] = 0;
    } else {
      tangents[i] = (s0 + s1) / 2;
    }
  }

  for (let i = 0; i < n - 1; i += 1) {
    if (slopes[i] === 0) {
      tangents[i] = 0;
      tangents[i + 1] = 0;
    } else {
      const a = tangents[i] / slopes[i];
      const b = tangents[i + 1] / slopes[i];
      const mag = a * a + b * b;
      if (mag > 9) {
        const tau = 3 / Math.sqrt(mag);
        tangents[i] = tau * a * slopes[i];
        tangents[i + 1] = tau * b * slopes[i];
      }
    }
  }

  let d = `M ${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < n - 1; i += 1) {
    const h = dx[i] / 3;
    const cp1x = pts[i].x + h;
    const cp1y = pts[i].y + tangents[i] * h;
    const cp2x = pts[i + 1].x - h;
    const cp2y = pts[i + 1].y - tangents[i + 1] * h;
    d += ` C ${cp1x.toFixed(1)},${cp1y.toFixed(1)} ${cp2x.toFixed(1)},${cp2y.toFixed(1)} ${pts[i + 1].x.toFixed(1)},${pts[i + 1].y.toFixed(1)}`;
  }
  return d;
}

export default function StripChartRecorder({
  history,
  threshold,
  stats,
  chartPaused,
  onTogglePause,
  onClearHistory,
  compact = false,
  onOpenFullRecorder,
}) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const [showTemp, setShowTemp] = useState(true);
  const [showHum, setShowHum] = useState(true);
  const [showThreshold, setShowThreshold] = useState(true);

  const width = 880;
  const height = compact ? 236 : 330;
  const pad = { top: 20, right: 44, bottom: 28, left: 42 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;
  const baselineY = pad.top + plotH;

  const tempMin = 15;
  const tempMax = 45;
  const humMin = 20;
  const humMax = 95;

  const mapX = (index, total) => {
    if (total <= 1) return pad.left + plotW / 2;
    return pad.left + (index / (total - 1)) * plotW;
  };

  const mapTempY = (t) => {
    const clamped = Math.max(tempMin, Math.min(tempMax, t));
    return pad.top + ((tempMax - clamped) / (tempMax - tempMin)) * plotH;
  };

  const mapHumY = (h) => {
    const clamped = Math.max(humMin, Math.min(humMax, h));
    return pad.top + ((humMax - clamped) / (humMax - humMin)) * plotH;
  };

  const tempCoords =
    history.length === 1
      ? [
          { x: pad.left, y: mapTempY(history[0].suhu) },
          { x: pad.left + plotW, y: mapTempY(history[0].suhu) },
        ]
      : history.map((pt, i) => ({
          x: mapX(i, history.length),
          y: mapTempY(pt.suhu),
        }));

  const humCoords =
    history.length === 1
      ? [
          { x: pad.left, y: mapHumY(history[0].lembab) },
          { x: pad.left + plotW, y: mapHumY(history[0].lembab) },
        ]
      : history.map((pt, i) => ({
          x: mapX(i, history.length),
          y: mapHumY(pt.lembab),
        }));

  const tempPath = buildMonotonePath(tempCoords);
  const humPath = buildMonotonePath(humCoords);

  const tempAreaPath =
    tempCoords.length >= 2
      ? `${tempPath} L ${pad.left + plotW},${baselineY} L ${pad.left},${baselineY} Z`
      : '';

  const thresholdY = mapTempY(threshold);
  const gridTemps = [15, 25, 30, 35, 45];

  const latestPoint = history.length > 0 ? history[history.length - 1] : null;
  const hoveredPoint = hoverIdx !== null && history[hoverIdx] ? history[hoverIdx] : null;
  const displayPoint = hoveredPoint || latestPoint;
  const hoveredX = hoverIdx !== null ? mapX(hoverIdx, history.length) : 0;

  // Pick up to 5 evenly-spaced X-axis time ticks without duplicates
  const xTickIndices = [];
  if (history.length === 1) {
    xTickIndices.push(0);
  } else if (history.length > 1) {
    const stepCount = Math.min(4, history.length - 1);
    for (let k = 0; k <= stepCount; k += 1) {
      const idx = Math.round((k / stepCount) * (history.length - 1));
      if (!xTickIndices.includes(idx)) xTickIndices.push(idx);
    }
  }

  const chartTile = (
    <article
      className={`bento-tile flex h-full flex-col justify-between p-5 sm:p-6 ${
        !compact ? 'col-span-2 lg:col-span-4' : ''
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-[16px] font-medium tracking-[-0.015em] text-[var(--ink)]">
            {compact ? 'Tren Telemetri' : 'Grafik Tren Suhu & Kelembaban'}
          </h2>

          {compact ? (
            <div className="flex flex-wrap items-center gap-3 text-[12px] text-[var(--muted)]">
              <span className="inline-flex items-center gap-1.5 text-[var(--ink)]">
                <span className="h-0.5 w-3.5 bg-[var(--chart-temp)]" />
                Suhu
              </span>
              <span className="inline-flex items-center gap-1.5 text-[var(--ink)]">
                <span className="h-0.5 w-3.5 bg-[var(--chart-hum)]" />
                Kelembaban
              </span>
              <span className="hidden sm:inline-flex items-center gap-1.5 font-mono-tabular">
                <span className="h-0.5 w-3.5 border-t-2 border-dashed border-[var(--chart-threshold)]" />
                {threshold.toFixed(1)}°C
              </span>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                aria-pressed={showTemp}
                onClick={() => setShowTemp((v) => !v)}
                className={`btn-tactile min-h-[32px] border px-2.5 text-[12px] ${
                  showTemp
                    ? 'border-[var(--chart-temp)] bg-[var(--chart-temp-fill)] text-[var(--ink)]'
                    : 'border-[var(--hairline)] bg-[var(--bg-well)] text-[var(--muted)] opacity-65'
                }`}
              >
                <span className="h-0.5 w-3 bg-[var(--chart-temp)]" />
                <span>Suhu</span>
              </button>
              <button
                type="button"
                aria-pressed={showHum}
                onClick={() => setShowHum((v) => !v)}
                className={`btn-tactile min-h-[32px] border px-2.5 text-[12px] ${
                  showHum
                    ? 'border-[var(--chart-hum)] bg-[var(--bg-well)] text-[var(--ink)]'
                    : 'border-[var(--hairline)] bg-[var(--bg-well)] text-[var(--muted)] opacity-65'
                }`}
              >
                <span className="h-0.5 w-3 bg-[var(--chart-hum)]" />
                <span>Kelembaban</span>
              </button>
              <button
                type="button"
                aria-pressed={showThreshold}
                onClick={() => setShowThreshold((v) => !v)}
                className={`btn-tactile min-h-[32px] border px-2.5 font-mono-tabular text-[12px] ${
                  showThreshold
                    ? 'border-[var(--chart-threshold)] bg-[var(--bg-well)] text-[var(--ink)]'
                    : 'border-[var(--hairline)] bg-[var(--bg-well)] text-[var(--muted)] opacity-65'
                }`}
              >
                <span className="h-0.5 w-3 border-t-2 border-dashed border-[var(--chart-threshold)]" />
                <span>{threshold.toFixed(1)}°C</span>
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {displayPoint && (
            <span className="font-mono-tabular bg-[var(--bg-well)] px-2.5 py-1 text-[12px] text-[var(--ink)]">
              {displayPoint.time} · {displayPoint.suhu.toFixed(1)}°C · {displayPoint.lembab.toFixed(1)}%
            </span>
          )}

          {compact && onOpenFullRecorder ? (
            <button
              type="button"
              onClick={onOpenFullRecorder}
              className="btn-tactile min-h-[34px] border border-[var(--hairline-strong)] bg-[var(--bg-well)] px-3 text-[12px] text-[var(--ink)] hover:bg-[var(--bg-well-deep)]"
            >
              <span>Analitik</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={onTogglePause}
                className="btn-tactile min-h-[36px] border border-[var(--hairline-strong)] bg-[var(--bg-well)] px-3.5 text-[12px] text-[var(--ink)] hover:bg-[var(--bg-well-deep)]"
              >
                {chartPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                <span>{chartPaused ? 'Lanjutkan' : 'Jeda'}</span>
              </button>
              <button
                type="button"
                onClick={onClearHistory}
                className="btn-tactile min-h-[36px] border border-[var(--hairline-strong)] bg-[var(--bg-well)] px-3.5 text-[12px] text-[var(--ink)] hover:bg-[var(--bg-well-deep)]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Wave Style Chart with Clean X & Y Axis Labels */}
      <div className="relative mt-4 overflow-hidden border border-[var(--hairline)] bg-[var(--chart-bg)] p-2.5 sm:p-3.5">
        {hoveredPoint && (
          <div
            className="pointer-events-none absolute top-3.5 z-10 hidden sm:block border border-[var(--hairline-strong)] bg-[var(--bg-plate)] px-3 py-2 font-mono-tabular text-[11.5px] transition-all duration-[250ms]"
            style={{
              left: `${Math.min(72, Math.max(8, (hoveredX / width) * 100))}%`,
            }}
          >
            <div className="flex items-center justify-between gap-4 border-b border-[var(--hairline)] pb-1 text-[var(--muted)]">
              <span>{hoveredPoint.time}</span>
              <span
                className="font-medium"
                style={{
                  color:
                    hoveredPoint.suhu >= threshold
                      ? 'var(--chart-threshold)'
                      : 'var(--chart-hum)',
                }}
              >
                {hoveredPoint.suhu >= threshold ? 'OVERHEAT' : 'NORMAL'}
              </span>
            </div>
            <div className="mt-1 flex items-center gap-3 text-[var(--ink)]">
              <span>T: {hoveredPoint.suhu.toFixed(1)} °C</span>
              <span>RH: {hoveredPoint.lembab.toFixed(1)} %</span>
            </div>
          </div>
        )}

        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="block w-full h-auto select-none overflow-visible"
          role="img"
          aria-label="Grafik garis gelombang suhu dan kelembaban beserta sumbu X dan Y"
          onMouseLeave={() => setHoverIdx(null)}
        >
          {/* Left Y-Axis Labels (°C) */}
          {gridTemps.map((val) => {
            const y = mapTempY(val);
            return (
              <text
                key={val}
                x={pad.left - 8}
                y={y + 4}
                textAnchor="end"
                className="font-mono-tabular fill-[var(--muted)] text-[11px]"
              >
                {val}°
              </text>
            );
          })}

          {/* Right Y-Axis Labels (% RH) */}
          {[20, 50, 70, 95].map((hVal) => {
            const y = mapHumY(hVal);
            return (
              <text
                key={hVal}
                x={pad.left + plotW + 8}
                y={y + 4}
                textAnchor="start"
                fill="var(--chart-hum)"
                className="font-mono-tabular text-[11px]"
              >
                {hVal}%
              </text>
            );
          })}

          {/* Dashed Overheat Threshold Line */}
          {showThreshold && (
            <line
              x1={pad.left}
              y1={thresholdY}
              x2={pad.left + plotW}
              y2={thresholdY}
              stroke="var(--chart-threshold)"
              strokeWidth="1.5"
              strokeDasharray="6 6"
            />
          )}

          {/* Temperature Area Wash */}
          {showTemp && tempAreaPath && (
            <path d={tempAreaPath} fill="var(--chart-temp-fill)" />
          )}

          {/* Humidity Smooth Wave */}
          {showHum && humPath && (
            <path
              d={humPath}
              fill="none"
              stroke="var(--chart-hum)"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Temperature Smooth Wave */}
          {showTemp && tempPath && (
            <path
              d={tempPath}
              fill="none"
              stroke="var(--chart-temp)"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Baseline & Left/Right Axis Rules */}
          <line
            x1={pad.left}
            y1={baselineY}
            x2={pad.left + plotW}
            y2={baselineY}
            stroke="var(--hairline)"
            strokeWidth="1"
          />

          {/* Hover-only crosshair & active dots */}
          {hoverIdx !== null && history[hoverIdx] && (
            <g className="pointer-events-none">
              <line
                x1={hoveredX}
                y1={pad.top}
                x2={hoveredX}
                y2={baselineY}
                stroke="var(--hairline-strong)"
                strokeWidth="1"
              />
              {showHum && (
                <circle
                  cx={hoveredX}
                  cy={mapHumY(history[hoverIdx].lembab)}
                  r="4"
                  fill="var(--chart-hum)"
                  stroke="var(--bg-plate)"
                  strokeWidth="1.5"
                />
              )}
              {showTemp && (
                <circle
                  cx={hoveredX}
                  cy={mapTempY(history[hoverIdx].suhu)}
                  r="4.5"
                  fill="var(--chart-temp)"
                  stroke="var(--bg-plate)"
                  strokeWidth="1.5"
                />
              )}
            </g>
          )}

          {/* Invisible Scrub Targets */}
          {history.map((pt, idx) => {
            const cx = mapX(idx, history.length);
            const sliceW =
              history.length === 1 ? plotW : Math.max(12, plotW / Math.max(history.length - 1, 1));
            return (
              <rect
                key={pt.id}
                x={Math.max(pad.left, cx - sliceW / 2)}
                y={pad.top}
                width={sliceW}
                height={plotH}
                fill="transparent"
                onMouseEnter={() => setHoverIdx(idx)}
              />
            );
          })}

          {/* X-Axis Timestamp Labels */}
          {xTickIndices.map((idx, pos) => {
            const x = mapX(idx, history.length);
            const anchor =
              xTickIndices.length === 1
                ? 'middle'
                : pos === 0
                  ? 'start'
                  : pos === xTickIndices.length - 1
                    ? 'end'
                    : 'middle';
            return (
              <text
                key={`xtick-${history[idx].id}`}
                x={x}
                y={height - 6}
                textAnchor={anchor}
                className="font-mono-tabular fill-[var(--muted)] text-[11px]"
              >
                {history[idx].time}
              </text>
            );
          })}

          {/* Empty State Text */}
          {history.length === 0 && (
            <text
              x={pad.left + plotW / 2}
              y={pad.top + plotH * 0.68}
              textAnchor="middle"
              className="fill-[var(--muted)] text-[13px]"
            >
              Menunggu data dari Wemos D1 Mini atau Simulator...
            </text>
          )}
        </svg>
      </div>
    </article>
  );

  if (compact) return chartTile;

  return (
    <div className="bento-grid grid-cols-2 lg:grid-cols-4">
      <div className="bento-tile p-5">
        <span className="text-[12px] text-[var(--muted)]">Suhu Minimum</span>
        <strong className="font-mono-tabular mt-1.5 block text-[26px] font-medium tracking-[-0.02em] text-[var(--ink)]">
          {stats.minTemp !== null ? `${stats.minTemp.toFixed(1)} °C` : '--.- °C'}
        </strong>
      </div>
      <div className="bento-tile p-5">
        <span className="text-[12px] text-[var(--muted)]">Suhu Maksimum</span>
        <strong className="font-mono-tabular mt-1.5 block text-[26px] font-medium tracking-[-0.02em] text-[var(--ink)]">
          {stats.maxTemp !== null ? `${stats.maxTemp.toFixed(1)} °C` : '--.- °C'}
        </strong>
      </div>
      <div className="bento-tile p-5">
        <span className="text-[12px] text-[var(--muted)]">Rata-Rata Suhu</span>
        <strong className="font-mono-tabular mt-1.5 block text-[26px] font-medium tracking-[-0.02em] text-[var(--ink)]">
          {stats.avgTemp !== null ? `${stats.avgTemp.toFixed(1)} °C` : '--.- °C'}
        </strong>
      </div>
      <div className="bento-tile p-5">
        <span className="text-[12px] text-[var(--muted)]">Rata-Rata Kelembaban</span>
        <strong className="font-mono-tabular mt-1.5 block text-[26px] font-medium tracking-[-0.02em] text-[var(--ink)]">
          {stats.avgHum !== null ? `${stats.avgHum.toFixed(1)} %` : '--.- %'}
        </strong>
      </div>
      {chartTile}
    </div>
  );
}
