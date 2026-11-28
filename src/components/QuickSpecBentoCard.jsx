import { ArrowRight } from 'lucide-react';

export default function QuickSpecBentoCard({ topicPrefix, onOpenArchitecture }) {
  return (
    <article className="bento-tile flex h-full flex-col justify-between p-5 sm:p-6">
      <div>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[16px] font-medium tracking-[-0.015em] text-[var(--ink)]">
            Perangkat Target
          </h2>
          <span className="font-mono-tabular bg-[var(--bg-well)] px-2.5 py-0.5 text-[11px] text-[var(--muted)]">
            ESP8266
          </span>
        </div>

        <dl className="mt-4 divide-y divide-[var(--hairline)] text-[13px]">
          <div className="flex items-center justify-between gap-3 py-2.5">
            <dt className="text-[var(--muted)]">Board</dt>
            <dd className="font-medium text-[var(--ink)]">Wemos D1 Mini</dd>
          </div>
          <div className="flex items-center justify-between gap-3 py-2.5">
            <dt className="text-[var(--muted)]">Sensor DHT11</dt>
            <dd className="font-mono-tabular text-[var(--ink)]">Pin D4 · 5 dtk</dd>
          </div>
          <div className="flex items-center justify-between gap-3 py-2.5">
            <dt className="text-[var(--muted)]">Relay &amp; Buzzer</dt>
            <dd className="font-mono-tabular text-[var(--ink)]">D1 · D2 (Active-LOW)</dd>
          </div>
          <div className="flex items-center justify-between gap-3 py-2.5">
            <dt className="text-[var(--muted)]">Prefix Topik</dt>
            <dd className="font-mono-tabular truncate text-[var(--ink)]">{topicPrefix}</dd>
          </div>
        </dl>
      </div>

      <button
        type="button"
        onClick={onOpenArchitecture}
        className="btn-tactile mt-4 w-full border border-[var(--hairline-strong)] bg-[var(--bg-well)] px-3.5 text-[13px] text-[var(--ink)] hover:bg-[var(--bg-well-deep)]"
      >
        <span>Lihat Arsitektur &amp; Tim</span>
        <ArrowRight className="h-3.5 w-3.5" />
      </button>
    </article>
  );
}
