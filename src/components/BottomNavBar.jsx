import { Activity, Cpu, LayoutGrid, Terminal } from 'lucide-react';

const NAV_TABS = [
  { id: 'console', label: 'Konsol', Icon: LayoutGrid },
  { id: 'recorder', label: 'Analitik', Icon: Activity },
  { id: 'bus', label: 'Log MQTT', Icon: Terminal },
  { id: 'datasheet', label: 'Arsitektur', Icon: Cpu },
];

export default function BottomNavBar({ activeTab, onTabChange, logCount }) {
  return (
    <nav
      aria-label="Navigasi ruang kerja"
      role="tablist"
      className="fixed bottom-0 inset-x-0 z-30 border-t border-[var(--hairline-strong)] bg-[var(--bg-chassis)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="mx-auto max-w-[1320px] px-3 sm:px-4 lg:px-8">
        <div className="grid grid-cols-4 gap-[1px] border-x border-[var(--hairline-strong)] bg-[var(--hairline-strong)]">
          {NAV_TABS.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onTabChange(id)}
                className={`focus-ring transition-smooth flex min-h-[54px] flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 px-2 py-2 text-[11.5px] sm:text-[13px] font-medium cursor-pointer ${
                  active
                    ? 'bg-[var(--ink)] text-[var(--bg-plate)] border-t-2 border-t-[var(--accent)]'
                    : 'bg-[var(--bg-plate)] text-[var(--muted)] hover:bg-[var(--bg-well)] hover:text-[var(--ink)] border-t-2 border-t-transparent'
                }`}
              >
                <div className="flex items-center gap-1">
                  <Icon className="h-4 w-4 shrink-0" />
                  {id === 'bus' && logCount > 0 && (
                    <span
                      className={`font-mono-tabular sm:hidden px-1 py-0 text-[10px] leading-[15px] ${
                        active
                          ? 'bg-[var(--bg-plate)]/15 text-[var(--bg-plate)]'
                          : 'bg-[var(--bg-well)] text-[var(--ink)]'
                      }`}
                    >
                      {logCount}
                    </span>
                  )}
                </div>
                <span className="truncate">{label}</span>
                {id === 'bus' && logCount > 0 && (
                  <span
                    className={`font-mono-tabular hidden sm:inline-block px-1.5 py-0.5 text-[11px] ${
                      active
                        ? 'bg-[var(--bg-plate)]/15 text-[var(--bg-plate)]'
                        : 'bg-[var(--bg-well)] text-[var(--ink)]'
                    }`}
                  >
                    {logCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
