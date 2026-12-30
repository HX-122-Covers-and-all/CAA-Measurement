import { describe, expect, it } from 'vitest';
import { ANY_DATE, customDates, matchesDate } from './dateFilter';

const now = new Date(2026, 11, 29, 15);
const at = (day: number, hour = 12) => new Date(2026, 11, day, hour).toISOString();

describe('matchesDate', () => {
  it('counts whole days back from today', () => {
    const today = { ...ANY_DATE, preset: 'today' as const };
    const week = { ...ANY_DATE, preset: 'week' as const };
    expect([matchesDate(at(29, 0), today, now), matchesDate(at(28, 23), today, now)]).toEqual([true, false]);
    expect([matchesDate(at(23, 0), week, now), matchesDate(at(22, 23), week, now)]).toEqual([true, false]);
  });

  it('includes both ends of a range, open or backwards', () => {
    for (const filter of [customDates('2026-12-10', '2026-12-12'), customDates('2026-12-12', '2026-12-10')]) {
      expect([9, 10, 12, 13].map((d) => matchesDate(at(d), filter, now))).toEqual([false, true, true, false]);
    }
    expect(matchesDate(at(1), customDates('', '2026-12-12'), now)).toBe(true);
    expect(customDates('', '')).toEqual(ANY_DATE);
  });
});
