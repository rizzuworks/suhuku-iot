import { ArrowRight } from 'lucide-react';
import {
  CONTROL_RULES,
  TEAM_INFO,
  WEMOS_PINOUT_SPEC,
  getTopicSpecs,
} from '../constants/suhukuData';
import { shortBrokerHost } from '../hooks/useSuhukuSystem';

export default function HardwareArchitectureView({
  config,
  telemetry,
  deviceStatus,
  connStatus,
}) {
  const topicSpecs = getTopicSpecs(config.topicPrefix);
  const isConnected = connStatus === 'connected' || connStatus === 'sim';
  const tempText =
    telemetry.suhu !== null && Number.isFinite(telemetry.suhu)
      ? `${telemetry.suhu.toFixed(1)} °C`
      : '--.- °C';

  return (
    <div className="bento-grid grid-cols-1 lg:grid-cols-12">
      {/* Row 1 (Full 12 Cols): Uniform Sharp Signal Flow */}
      <article className="bento-tile p-5 sm:p-6 lg:col-span-12">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[16px] font-medium tracking-[-0.015em] text-[var(--ink)]">
            Topologi Sinyal Real-Time
          </h2>
          <span className="font-mono-tabular bg-[var(--bg-well)] px-2.5 py-1 text-[12px] text-[var(--muted)] [overflow-wrap:anywhere]">
            {TEAM_INFO.firmwareTarget}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr] md:items-stretch">
          <div className="bento-well border border-[var(--hairline)] p-4">
            <span className="font-mono-tabular text-[11px] text-[var(--muted)]">
              Sensor · Pin D4
            </span>
            <strong className="mt-1 block text-[15px] font-medium text-[var(--ink)]">
              DHT11 (KY-015)
            </strong>
            <span className="font-mono-tabular mt-1.5 block text-[13px] text-[var(--accent)]">
              {tempText} · 5 dtk
            </span>
          </div>

          <div className="hidden md:flex items-center justify-center text-[var(--muted)]" aria-hidden="true">
            <ArrowRight className={`h-4 w-4 ${isConnected ? 'text-[var(--ink)]' : ''}`} />
          </div>

          <div className="bento-well border border-[var(--hairline)] p-4">
            <span className="font-mono-tabular text-[11px] text-[var(--muted)]">
              Mikrokontroler
            </span>
            <strong className="mt-1 block text-[15px] font-medium text-[var(--ink)]">
              Wemos D1 Mini
            </strong>
            <span className="font-mono-tabular mt-1.5 block text-[12px] text-[var(--status-ok)]">
              {deviceStatus.mode} · Relay {deviceStatus.relay}
            </span>
          </div>

          <div className="hidden md:flex items-center justify-center text-[var(--muted)]" aria-hidden="true">
            <ArrowRight className={`h-4 w-4 ${isConnected ? 'text-[var(--accent)]' : ''}`} />
          </div>

          <div className="bento-well border border-[var(--hairline)] p-4">
            <span className="font-mono-tabular text-[11px] text-[var(--muted)]">
              TCP 1883 / WSS 8884
            </span>
            <strong className="mt-1 block text-[15px] font-medium text-[var(--ink)] [overflow-wrap:anywhere]">
              {config.sourceMode === 'sim' ? 'Simulator Bus' : shortBrokerHost(config.brokerUrl)}
            </strong>
            <span className="font-mono-tabular mt-1.5 block text-[12px] text-[var(--muted)] [overflow-wrap:anywhere]">
              {config.topicPrefix}
            </span>
          </div>

          <div className="hidden md:flex items-center justify-center text-[var(--muted)]" aria-hidden="true">
            <ArrowRight className={`h-4 w-4 ${isConnected ? 'text-[var(--ink)]' : ''}`} />
          </div>

          <div className="bento-well border border-[var(--hairline-strong)] border-t-2 border-t-[var(--accent)] p-4">
            <span className="font-mono-tabular text-[11px] text-[var(--muted)]">Klien Web</span>
            <strong className="mt-1 block text-[15px] font-medium text-[var(--ink)]">
              Suhuku-IoT
            </strong>
            <span className="font-mono-tabular mt-1.5 block text-[12px] text-[var(--accent)]">
              Ambang {config.threshold.toFixed(1)}°C
            </span>
          </div>
        </div>
      </article>

      {/* Row 2: Topics (7 cols) + Pinout (5 cols) — Full Text Wrap, Zero Border Clipping */}
      <article className="bento-tile p-5 sm:p-6 lg:col-span-7">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[16px] font-medium tracking-[-0.015em] text-[var(--ink)]">
            Pemetaan Topik MQTT
          </h2>
          <span className="font-mono-tabular bg-[var(--bg-well)] px-2.5 py-0.5 text-[11.5px] text-[var(--muted)]">
            QoS 0
          </span>
        </div>

        <div className="mt-4 divide-y divide-[var(--hairline)]">
          {topicSpecs.map((row) => (
            <div key={row.topic} className="py-3.5 first:pt-0 last:pb-0 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <code className="font-mono-tabular text-[12.5px] font-medium text-[var(--ink)] [overflow-wrap:anywhere]">
                  {row.topic}
                </code>
                <span className="font-mono-tabular shrink-0 bg-[var(--bg-well)] px-2 py-0.5 text-[11px] text-[var(--muted)]">
                  {row.direction}
                </span>
              </div>
              <div className="mt-2 bento-well border border-[var(--hairline)] px-3 py-1.5 font-mono-tabular text-[12px] text-[var(--muted)] [overflow-wrap:anywhere]">
                {row.payload}
              </div>
            </div>
          ))}
        </div>
      </article>

      <article className="bento-tile p-5 sm:p-6 lg:col-span-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[16px] font-medium tracking-[-0.015em] text-[var(--ink)]">
            Pinout Wemos D1 Mini
          </h2>
          <span className="font-mono-tabular bg-[var(--bg-well)] px-2.5 py-0.5 text-[11.5px] text-[var(--muted)]">
            ESP8266
          </span>
        </div>

        <div className="mt-4 divide-y divide-[var(--hairline)]">
          {WEMOS_PINOUT_SPEC.map((row) => (
            <div key={row.component} className="py-3.5 first:pt-0 last:pb-0 min-w-0">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <strong className="text-[13.5px] font-medium text-[var(--ink)]">
                  {row.component}
                </strong>
                <span className="font-mono-tabular shrink-0 text-[12px] font-medium text-[var(--accent)]">
                  {row.pin}
                </span>
              </div>
              <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--muted)] break-words">
                {row.detail}
              </p>
            </div>
          ))}
        </div>
      </article>

      {/* Row 3: Control Logic (7 cols) + Uniform Team Tile (5 cols) */}
      <article className="bento-tile p-5 sm:p-6 lg:col-span-7">
        <h2 className="text-[16px] font-medium tracking-[-0.015em] text-[var(--ink)]">
          Logika Mode AUTO &amp; MANUAL
        </h2>

        <div className="mt-4 grid grid-cols-1 gap-[1px] border border-[var(--hairline)] bg-[var(--hairline)] sm:grid-cols-2">
          {CONTROL_RULES.map((rule) => (
            <div key={rule.id} className="bg-[var(--bg-well)] p-4 min-w-0">
              <strong className="block text-[13.5px] font-medium text-[var(--ink)]">
                {rule.title}
              </strong>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-[var(--muted)] break-words">
                {rule.description}
              </p>
            </div>
          ))}
        </div>
      </article>

      <article className="bento-tile flex flex-col justify-between p-5 sm:p-6 lg:col-span-5">
        <div>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[16px] font-medium tracking-[-0.015em] text-[var(--ink)]">
              {TEAM_INFO.group}
            </h2>
            <span className="font-mono-tabular bg-[var(--bg-well)] px-2.5 py-0.5 text-[11.5px] text-[var(--muted)]">
              UNESA 2026
            </span>
          </div>
          <p className="mt-1 text-[12.5px] text-[var(--muted)]">{TEAM_INFO.department}</p>

          <div className="mt-4 grid grid-cols-1 gap-[1px] border border-[var(--hairline)] bg-[var(--hairline)] sm:grid-cols-2">
            {TEAM_INFO.members.map((member) => (
              <div key={member.nim} className="bg-[var(--bg-well)] p-3 min-w-0">
                <strong className="block text-[13.5px] font-medium text-[var(--ink)]">
                  {member.name}
                </strong>
                <span className="font-mono-tabular mt-0.5 block text-[12px] text-[var(--muted)]">
                  {member.nim}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-5 border-t border-[var(--hairline)] pt-3.5 text-[13px] text-[var(--muted)]">
          Dosen Pengampu:{' '}
          <strong className="font-medium text-[var(--ink)]">{TEAM_INFO.lecturer}</strong>
        </div>
      </article>
    </div>
  );
}
