import { useId, useRef, type ReactNode, type KeyboardEvent } from 'react';
import { cn } from './cn';

export interface TabDef<K extends string> { key: K; label: ReactNode; icon?: ReactNode }

/** WAI-ARIA tabs (arrow-key navigation). The panel content is rendered by the caller. */
export function Tabs<K extends string>({ tabs, value, onChange, children, label }: {
  tabs: readonly TabDef<K>[];
  value: K;
  onChange: (k: K) => void;
  children: ReactNode;
  label: string;
}) {
  const id = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: KeyboardEvent, i: number) => {
    const dir = document.documentElement.dir === 'rtl' ? -1 : 1;
    let n = -1;
    if (e.key === 'ArrowRight') n = (i + dir + tabs.length) % tabs.length;
    if (e.key === 'ArrowLeft') n = (i - dir + tabs.length) % tabs.length;
    if (e.key === 'Home') n = 0;
    if (e.key === 'End') n = tabs.length - 1;
    if (n >= 0) {
      e.preventDefault();
      onChange(tabs[n]!.key);
      refs.current[n]?.focus();
    }
  };
  return (
    <div>
      <div role="tablist" aria-label={label} className="mb-5 flex gap-1 overflow-x-auto border-b border-slate-200">
        {tabs.map((tb, i) => {
          const selected = tb.key === value;
          return (
            <button key={tb.key} ref={(el) => { refs.current[i] = el; }} role="tab" id={`${id}-${tb.key}`} type="button"
              aria-selected={selected} aria-controls={`${id}-panel`} tabIndex={selected ? 0 : -1}
              onClick={() => onChange(tb.key)} onKeyDown={(e) => onKey(e, i)}
              className={cn('-mb-px flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-medium',
                selected ? 'border-brand-700 text-brand-800' : 'border-transparent text-slate-600 hover:text-slate-900')}>
              {tb.icon}{tb.label}
            </button>
          );
        })}
      </div>
      <div role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-${value}`}>{children}</div>
    </div>
  );
}
