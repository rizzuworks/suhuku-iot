import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

export default function CustomDropdown({
  id,
  value,
  options,
  onChange,
  ariaLabelledBy,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(-1);
  const containerRef = useRef(null);

  const selectedOption = options.find((opt) => opt.value === value) || options[0];

  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [isOpen]);

  const handleTriggerKeyDown = (e) => {
    if (e.key === 'Escape') {
      setIsOpen(false);
      return;
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!isOpen) {
        const curIdx = options.findIndex((o) => o.value === value);
        setHighlightedIdx(curIdx >= 0 ? curIdx : 0);
        setIsOpen(true);
        return;
      }
      setHighlightedIdx((prev) => {
        if (e.key === 'ArrowDown') return (prev + 1) % options.length;
        return (prev - 1 + options.length) % options.length;
      });
    } else if (e.key === 'Enter' || e.key === ' ') {
      if (isOpen && highlightedIdx >= 0 && options[highlightedIdx]) {
        e.preventDefault();
        onChange(options[highlightedIdx].value);
        setIsOpen(false);
      }
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-labelledby={ariaLabelledBy}
        onClick={() => {
          const curIdx = options.findIndex((o) => o.value === value);
          setHighlightedIdx(curIdx >= 0 ? curIdx : 0);
          setIsOpen((prev) => !prev);
        }}
        onKeyDown={handleTriggerKeyDown}
        className={`focus-ring transition-smooth flex min-h-[48px] w-full items-center justify-between gap-3 border px-3.5 py-2.5 text-left text-[14px] cursor-pointer ${
          isOpen
            ? 'border-[var(--accent)] bg-[var(--bg-plate)] text-[var(--ink)]'
            : 'border-[var(--hairline-strong)] bg-[var(--bg-well)] text-[var(--ink)] hover:bg-[var(--bg-well-deep)]'
        }`}
      >
        <span className="min-w-0 flex-1 break-words leading-snug">
          {selectedOption?.label}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[var(--muted)] transition-transform duration-[350ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isOpen ? 'rotate-180 text-[var(--accent)]' : 'rotate-0'
          }`}
        />
      </button>

      {/* Smooth 350ms Animated Dropdown Menu */}
      <div
        role="listbox"
        aria-labelledby={ariaLabelledBy}
        aria-hidden={!isOpen}
        className={`absolute left-0 right-0 top-[calc(100%+1px)] z-30 border border-[var(--hairline-strong)] bg-[var(--bg-plate)] divide-y divide-[var(--hairline)] transition-all duration-[350ms] ease-[cubic-bezier(0.22,1,0.36,1)] origin-top ${
          isOpen
            ? 'opacity-100 translate-y-0 scale-y-100 pointer-events-auto'
            : 'opacity-0 -translate-y-1.5 scale-y-95 pointer-events-none'
        }`}
      >
        {options.map((opt, idx) => {
          const isSelected = opt.value === value;
          const isHighlighted = idx === highlightedIdx;
          return (
            <button
              key={opt.value}
              type="button"
              role="option"
              aria-selected={isSelected}
              tabIndex={isOpen ? 0 : -1}
              onClick={() => {
                onChange(opt.value);
                setIsOpen(false);
              }}
              onMouseEnter={() => setHighlightedIdx(idx)}
              className={`focus-ring transition-smooth flex w-full items-center justify-between gap-3 px-3.5 py-3 text-left text-[13.5px] cursor-pointer border-l-2 ${
                isSelected
                  ? 'border-l-[var(--accent)] bg-[var(--accent-soft)] text-[var(--ink)] font-medium'
                  : isHighlighted
                    ? 'border-l-transparent bg-[var(--bg-well)] text-[var(--ink)]'
                    : 'border-l-transparent bg-[var(--bg-plate)] text-[var(--muted)] hover:bg-[var(--bg-well)] hover:text-[var(--ink)]'
              }`}
            >
              <span className="min-w-0 flex-1 break-words leading-snug">{opt.label}</span>
              {isSelected && <Check className="h-4 w-4 shrink-0 text-[var(--accent)]" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
