import { useMemo, useState } from 'react';
import { ArrowRight, Copy, Trash2 } from 'lucide-react';

export default function MqttLogInspector({
  logs,
  onClearLogs,
  onShowToast,
  compact = false,
  onOpenFullBus,
}) {
  const [directionFilter, setDirectionFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredLogs = useMemo(() => {
    let list = logs;
    if (!compact && directionFilter !== 'ALL') {
      list = list.filter((item) => item.direction === directionFilter);
    }
    if (!compact && searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (item) =>
          item.topic.toLowerCase().includes(q) ||
          item.payload.toLowerCase().includes(q)
      );
    }
    return compact ? list.slice(0, 5) : list;
  }, [compact, directionFilter, logs, searchQuery]);

  const handleCopy = () => {
    const text = logs
      .map((l) => `[${l.time}] [${l.direction}] ${l.topic} : ${l.payload}`)
      .join('\n');
    if (!text) {
      onShowToast('Belum ada log untuk disalin.', 'warn');
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        () => onShowToast('Log MQTT disalin ke clipboard.', 'success'),
        () => onShowToast('Gagal menyalin log ke clipboard.', 'warn')
      );
    }
  };

  const tagClass = (dir) => {
    if (dir === 'SUB') {
      return 'bg-[var(--status-ok-soft)] text-[var(--status-ok)]';
    }
    if (dir === 'PUB') {
      return 'bg-[var(--accent-soft)] text-[var(--accent)]';
    }
    return 'bg-[var(--bg-plate)] text-[var(--muted)]';
  };

  const shortTopic = (topic) => {
    const parts = topic.split('/');
    return parts.length > 2 ? parts.slice(-2).join('/') : topic;
  };

  return (
    <article className="bento-tile flex h-full flex-col justify-between p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2 className="text-[16px] font-medium tracking-[-0.015em] text-[var(--ink)]">
            Lalu Lintas MQTT
          </h2>
          <span className="font-mono-tabular bg-[var(--bg-well)] px-2 py-0.5 text-[11px] text-[var(--muted)]">
            {logs.length}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {compact && onOpenFullBus ? (
            <button
              type="button"
              onClick={onOpenFullBus}
              className="btn-tactile min-h-[34px] border border-[var(--hairline-strong)] bg-[var(--bg-well)] px-3 text-[12px] text-[var(--ink)] hover:bg-[var(--bg-well-deep)]"
            >
              <span>Buka Log</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari topik / payload..."
                aria-label="Cari topik atau payload log MQTT"
                className="focus-ring h-9 border border-[var(--hairline-strong)] bg-[var(--bg-well)] px-3 text-[13px] text-[var(--ink)] placeholder:text-[var(--muted)]"
              />
              <div className="flex items-center border border-[var(--hairline-strong)] bg-[var(--bg-well)]">
                {['ALL', 'SUB', 'PUB', 'SYS'].map((dir) => (
                  <button
                    key={dir}
                    type="button"
                    onClick={() => setDirectionFilter(dir)}
                    className={`focus-ring px-2.5 py-1.5 text-[12px] font-medium transition-colors cursor-pointer ${
                      directionFilter === dir
                        ? 'bg-[var(--ink)] text-[var(--bg-plate)]'
                        : 'text-[var(--muted)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {dir === 'ALL' ? 'Semua' : dir}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={handleCopy}
                className="btn-tactile min-h-[36px] border border-[var(--hairline-strong)] bg-[var(--bg-well)] px-3.5 text-[12px] text-[var(--ink)] hover:bg-[var(--bg-well-deep)]"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>Salin</span>
              </button>
              <button
                type="button"
                onClick={onClearLogs}
                className="btn-tactile min-h-[36px] border border-[var(--hairline-strong)] bg-[var(--bg-well)] px-3.5 text-[12px] text-[var(--ink)] hover:bg-[var(--bg-well-deep)]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Hapus</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Sharp Log Table */}
      <div
        role="log"
        aria-live="polite"
        className={`bento-well mt-4 border border-[var(--hairline)] divide-y divide-[var(--hairline)] overflow-y-auto ${
          compact ? 'max-h-[216px]' : 'max-h-[540px]'
        }`}
      >
        {filteredLogs.length === 0 ? (
          <div className="px-4 py-8 text-center font-mono-tabular text-[13px] text-[var(--muted)]">
            Belum ada paket tercatat.
          </div>
        ) : (
          filteredLogs.map((item) => (
            <div
              key={item.id}
              className={`grid grid-cols-1 gap-1 px-3.5 py-2.5 font-mono-tabular text-[12px] ${
                compact
                  ? 'sm:grid-cols-[64px_46px_115px_1fr] sm:items-center sm:gap-2.5'
                  : 'md:grid-cols-[76px_52px_minmax(190px,1fr)_minmax(190px,1.4fr)] md:items-center md:gap-3'
              }`}
            >
              <span className="text-[var(--muted)]">{item.time}</span>
              <span>
                <span
                  className={`inline-block px-2 py-0.5 text-[10.5px] font-medium ${tagClass(
                    item.direction
                  )}`}
                >
                  {item.direction}
                </span>
              </span>
              <span className="truncate text-[var(--ink)]" title={item.topic}>
                {compact ? shortTopic(item.topic) : item.topic}
              </span>
              <span className="truncate text-[var(--muted)]" title={item.payload}>
                {item.payload}
              </span>
            </div>
          ))
        )}
      </div>
    </article>
  );
}
