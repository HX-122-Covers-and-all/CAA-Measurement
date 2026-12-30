export type DatePreset = 'all' | 'today' | 'week' | 'month' | 'quarter' | 'custom';

/** A date filter. `from` and `to` are yyyy-mm-dd, either may be empty, and only count for `custom`. */
export interface DateFilter {
  preset: DatePreset;
  from: string;
  to: string;
}

export const ANY_DATE: DateFilter = { preset: 'all', from: '', to: '' };

const DAYS_BACK: Partial<Record<DatePreset, number>> = { today: 0, week: 6, month: 29, quarter: 89 };

/** Midnight in the viewer's own time zone. */
const dayStart = (date: Date, back = 0) => new Date(date.getFullYear(), date.getMonth(), date.getDate() - back).getTime();
const parseDay = (day: string) => new Date(`${day}T00:00`).getTime();

export function customDates(from: string, to: string): DateFilter {
  return from || to ? { preset: 'custom', from, to } : ANY_DATE;
}

/** Dates are compared by whole day. A range entered backwards still works. */
export function matchesDate(iso: string, filter: DateFilter, now = new Date()): boolean {
  if (filter.preset === 'all') return true;
  const day = dayStart(new Date(iso));
  if (filter.preset !== 'custom') return day >= dayStart(now, DAYS_BACK[filter.preset]) && day <= dayStart(now);
  let from = filter.from ? parseDay(filter.from) : -Infinity;
  let to = filter.to ? parseDay(filter.to) : Infinity;
  if (from > to) [from, to] = [to, from];
  return day >= from && day <= to;
}

const shortDay = (day: string) =>
  new Date(`${day}T00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

export function customDateLabel({ from, to }: DateFilter): string {
  if (from && to) return `${shortDay(from)} to ${shortDay(to)}`;
  return from ? `From ${shortDay(from)}` : `Until ${shortDay(to)}`;
}
