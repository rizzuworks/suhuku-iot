import { Play, SlidersHorizontal } from 'lucide-react';
import { shortBrokerHost } from '../hooks/useSuhukuSystem';

export default function StatusBentoCard({
  telemetry,
  isOverheat,
  connStatus,
  connLabel,
  wemosStatus,
  sourceMode,
  brokerUrl,
  threshold,
  onEnableSim,
  onOpenSettings,
}) {
  const hasReading = telemetry.suhu !== null && Number.isFinite(telemetry.suhu);
  const showSimQuickStart = !hasReading && sourceMode === 'live';

  let statusText = connLabel;
  if (sourceMode === 'sim') {
    statusText = isOverheat ? 'Overheat' : 'Normal';
  } else if (connStatus !== 'connected') {
    statusText = connLabel;
  } else if (wemosStatus === 'offline') {
    statusText = 'Wemos Offline';
  } else if (wemosStatus === 'waiting') {
    statusText = 'Menunggu Wemos';
  } else if (isOverheat) {
    statusText = 'Overheat';
  } else {
    statusText = hasReading ? 'Normal' : 'Wemos Aktif';
  }

  let dotColor = 'var(--muted)';
  if (sourceMode === 'sim') {
    dotColor = isOverheat ? 'var(--status-danger)' : 'var(--status-ok)';
  } else if (connStatus === 'disconnected') {
    dotColor = 'var(--status-danger)';
  } else if (connStatus === 'connecting') {
    dotColor = 'var(--status-warn)';
  } else if (wemosStatus === 'offline') {
    dotColor = 'var(--status-danger)';
  } else if (wemosStatus === 'waiting') {
    dotColor = 'var(--status-warn)';
  } else if (isOverheat) {
    dotColor = 'var(--status-danger)';
  } else {
    dotColor = 'var(--status-ok)';
  }

  const deviceLabel =
    sourceMode === 'sim'
      ? 'Simulator Lokal'
      : connStatus === 'disconnected'
        ? 'Broker Terputus'
        : connStatus === 'connecting'
          ? 'Menghubungkan...'
          : wemosStatus === 'online'
            ? 'Wemos Online'
            : wemosStatus === 'offline'
              ? 'Sinyal Terhenti'
              : 'Menunggu Data';

  return (
    <article className="bento-tile flex h-full flex-col justify-between p-5 sm:p-6">
      <div>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[16px] font-medium tracking-[-0.015em] text-[var(--ink)]">
            Status Sistem
          </h2>
          <span className="inline-flex items-center gap-1.5 bg-[var(--bg-well)] px-2.5 py-1 font-mono-tabular text-[12px] text-[var(--ink)]">
            <span
              className="h-2 w-2 shrink-0"
              style={{ backgroundColor: dotColor }}
            />
            {statusText}
          </span>
        </div>

        <dl className="mt-4 divide-y divide-[var(--hairline)] text-[13px]">
          <div className="flex items-center justify-between gap-3 py-2">
            <dt className="text-[var(--muted)]">Sumber</dt>
            <dd className="font-mono-tabular truncate font-medium text-[var(--ink)]">
              {sourceMode === 'sim' ? 'Simulator Wemos' : shortBrokerHost(brokerUrl)}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3 py-2">
            <dt className="text-[var(--muted)]">Perangkat</dt>
            <dd className="font-mono-tabular font-medium text-[var(--ink)]">
              {deviceLabel}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3 py-2">
            <dt className="text-[var(--muted)]">Pembaruan</dt>
            <dd className="font-mono-tabular font-medium text-[var(--ink)]">
              {telemetry.lastUpdate || 'Menunggu...'}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3 py-2">
            <dt className="text-[var(--muted)]">Paket</dt>
            <dd className="font-mono-tabular font-medium text-[var(--ink)]">
              {telemetry.packetCount} pkt
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3 py-2">
            <dt className="text-[var(--muted)]">Ambang</dt>
            <dd className="font-mono-tabular font-medium text-[var(--ink)]">
              {threshold.toFixed(1).replace('.', ',')} °C
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-4">
        {showSimQuickStart ? (
          <button
            type="button"
            onClick={onEnableSim}
            className="btn-tactile w-full bg-[var(--accent)] px-3.5 text-[13px] text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
          >
            <Play className="h-3.5 w-3.5" />
            <span>Jalankan Simulasi</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenSettings}
            className="btn-tactile w-full border border-[var(--hairline-strong)] bg-[var(--bg-well)] px-3.5 text-[13px] text-[var(--ink)] hover:bg-[var(--bg-well-deep)]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Atur Broker &amp; Ambang</span>
          </button>
        )}
      </div>
    </article>
  );
}
