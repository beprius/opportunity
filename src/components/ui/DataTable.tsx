import { useMemo, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from './cn';

export interface Column<T> {
  key: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  /** Value used for sorting; omit to make the column not sortable. */
  sortValue?: (row: T) => string | number | null | undefined;
  className?: string;
  headerClassName?: string;
}

export interface DataTableProps<T> {
  rows: readonly T[];
  columns: readonly Column<T>[];
  rowKey: (row: T) => string;
  /** Text used by the free search box; omit to hide the search box. */
  searchText?: (row: T) => string;
  initialSort?: { key: string; dir: 'asc' | 'desc' };
  pageSize?: number;
  selectable?: boolean;
  selected?: ReadonlySet<string>;
  onSelectedChange?: (s: Set<string>) => void;
  toolbar?: ReactNode;
  caption: string;
  empty?: ReactNode;
  rowClassName?: (row: T) => string | undefined;
}

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

export function compareValues(a: unknown, b: unknown): number {
  if (a == null && b == null) return 0;
  if (a == null) return 1;
  if (b == null) return -1;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return collator.compare(String(a), String(b));
}

export function DataTable<T>({
  rows, columns, rowKey, searchText, initialSort, pageSize: initialPageSize = 25, selectable, selected, onSelectedChange,
  toolbar, caption, empty, rowClassName,
}: DataTableProps<T>) {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState(initialSort ?? null);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(initialPageSize);

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    let out = q && searchText ? rows.filter((r) => searchText(r).toLocaleLowerCase().includes(q)) : [...rows];
    const col = sort && columns.find((c) => c.key === sort.key);
    if (col?.sortValue) {
      const sv = col.sortValue;
      out = out.map((r, i) => ({ r, i })).sort((a, b) => compareValues(sv(a.r), sv(b.r)) * (sort!.dir === 'asc' ? 1 : -1) || a.i - b.i).map((x) => x.r);
    }
    return out;
  }, [rows, query, sort, columns, searchText]);

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pages - 1);
  const visible = filtered.slice(current * pageSize, current * pageSize + pageSize);
  const sel = selected ?? new Set<string>();
  const allVisibleSelected = visible.length > 0 && visible.every((r) => sel.has(rowKey(r)));
  const allFilteredSelected = filtered.length > 0 && filtered.every((r) => sel.has(rowKey(r)));

  const toggle = (k: string) => {
    const n = new Set(sel);
    if (n.has(k)) n.delete(k); else n.add(k);
    onSelectedChange?.(n);
  };
  const toggleVisible = () => {
    const n = new Set(sel);
    visible.forEach((r) => (allVisibleSelected ? n.delete(rowKey(r)) : n.add(rowKey(r))));
    onSelectedChange?.(n);
  };

  const sortBy = (key: string) => {
    setSort((s) => (s?.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }));
    setPage(0);
  };

  return (
    <div className="space-y-3">
      {(searchText || toolbar) && (
        <div className="flex flex-wrap items-center gap-3">
          {searchText && (
            <div className="relative w-full max-w-xs">
              <Search aria-hidden className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <input type="search" value={query} onChange={(e) => { setQuery(e.target.value); setPage(0); }}
                placeholder={t('app.table.search')} aria-label={t('app.table.search')}
                className="h-10 w-full rounded-lg border border-slate-300 bg-white ps-9 pe-3 text-sm shadow-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/30" />
            </div>
          )}
          <div className="flex flex-1 flex-wrap items-center justify-end gap-2">{toolbar}</div>
        </div>
      )}
      {selectable && sel.size > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-900" role="status">
          <span>{t('app.table.selected', { count: sel.size })}</span>
          {!allFilteredSelected && (
            <button type="button" className="underline" onClick={() => onSelectedChange?.(new Set([...sel, ...filtered.map(rowKey)]))}>
              {t('app.table.selectAllFiltered', { count: filtered.length })}
            </button>
          )}
          <button type="button" className="underline" onClick={() => onSelectedChange?.(new Set())}>{t('app.table.clearSelection')}</button>
        </div>
      )}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead className="bg-slate-50">
            <tr>
              {selectable && (
                <th scope="col" className="w-10 px-3 py-3">
                  <input type="checkbox" checked={allVisibleSelected} onChange={toggleVisible} aria-label={t('app.table.selectPage')} className="size-4 accent-brand-700" />
                </th>
              )}
              {columns.map((c) => {
                const active = sort?.key === c.key;
                return (
                  <th key={c.key} scope="col" aria-sort={active ? (sort!.dir === 'asc' ? 'ascending' : 'descending') : undefined}
                    className={cn('whitespace-nowrap px-3 py-3 text-start font-semibold text-slate-700', c.headerClassName)}>
                    {c.sortValue ? (
                      <button type="button" onClick={() => sortBy(c.key)} className="inline-flex items-center gap-1 hover:text-slate-950">
                        {c.header}
                        {active ? (sort!.dir === 'asc' ? <ArrowUp className="size-3.5" aria-hidden /> : <ArrowDown className="size-3.5" aria-hidden />) : <ArrowUpDown className="size-3.5 text-slate-400" aria-hidden />}
                      </button>
                    ) : c.header}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {visible.length === 0 && (
              <tr><td colSpan={columns.length + (selectable ? 1 : 0)} className="px-3 py-10 text-center text-slate-500">{empty ?? t('app.table.empty')}</td></tr>
            )}
            {visible.map((r) => {
              const k = rowKey(r);
              return (
                <tr key={k} className={cn('hover:bg-slate-50', sel.has(k) && 'bg-brand-50/60', rowClassName?.(r))}>
                  {selectable && (
                    <td className="px-3 py-2.5">
                      <input type="checkbox" checked={sel.has(k)} onChange={() => toggle(k)} aria-label={t('app.table.selectRow')} className="size-4 accent-brand-700" />
                    </td>
                  )}
                  {columns.map((c) => <td key={c.key} className={cn('px-3 py-2.5 align-top', c.className)}>{c.cell(r)}</td>)}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600">
        <span>{t('app.table.showing', { from: filtered.length ? current * pageSize + 1 : 0, to: Math.min(filtered.length, (current + 1) * pageSize), total: filtered.length })}</span>
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-2">
            <span>{t('app.table.perPage')}</span>
            <select value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setPage(0); }} className="h-8 rounded-md border border-slate-300 bg-white px-2">
              {[10, 25, 50, 100].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
          <button type="button" onClick={() => setPage(current - 1)} disabled={current === 0} aria-label={t('app.table.previous')} className="rounded-md p-1.5 hover:bg-slate-100 disabled:opacity-40">
            <ChevronLeft className="size-4 rtl-flip" aria-hidden />
          </button>
          <span aria-live="polite">{current + 1} / {pages}</span>
          <button type="button" onClick={() => setPage(current + 1)} disabled={current >= pages - 1} aria-label={t('app.table.next')} className="rounded-md p-1.5 hover:bg-slate-100 disabled:opacity-40">
            <ChevronRight className="size-4 rtl-flip" aria-hidden />
          </button>
        </div>
      </div>
    </div>
  );
}
