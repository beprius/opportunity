import { i18n } from '@/i18n';

const locale = () => (i18n.language === 'ar' ? 'ar' : i18n.language || 'en');

/** Calendar date (YYYY-MM-DD) formatted without timezone shifts. */
export function fmtDate(iso: string | null | undefined): string {
  if (!iso) return '–';
  const d = new Date(`${iso.slice(0, 10)}T00:00:00Z`);
  return new Intl.DateTimeFormat(locale(), { dateStyle: 'medium', timeZone: 'UTC' }).format(d);
}

export function fmtDateTime(iso: string | null | undefined): string {
  if (!iso) return '–';
  return new Intl.DateTimeFormat(locale(), { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));
}

export function fmtNumber(n: number, digits = 2): string {
  return new Intl.NumberFormat(locale(), { maximumFractionDigits: digits }).format(n);
}

/** Port of details.component.ts#GetRemainingDays: round((endDate − now) / 1 day), 0 when the end date has passed. */
export function remainingDays(endDate: string, now: Date = new Date()): number {
  const end = Date.parse(`${endDate.slice(0, 10)}T00:00:00Z`);
  const diff = end - now.getTime();
  return diff < 0 ? 0 : Math.round(diff / 86_400_000);
}

export function activityStatus(a: { startDate: string; endDate: string }, now: Date = new Date()): 'upcoming' | 'active' | 'finished' {
  const today = now.toISOString().slice(0, 10);
  if (today < a.startDate) return 'upcoming';
  if (today > a.endDate) return 'finished';
  return 'active';
}
