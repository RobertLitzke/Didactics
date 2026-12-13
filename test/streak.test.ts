import { describe, expect, it } from 'vitest';
import { dayBefore, finishDays, localDay, streak } from '../src/streak';
import { emptyProgress, finishLesson } from '../src/progress';

describe('streak', () => {
  it('steps back a day across months, years and leap days', () => {
    expect(dayBefore('2026-03-01')).toBe('2026-02-28');
    expect(dayBefore('2024-03-01')).toBe('2024-02-29');
    expect(dayBefore('2027-01-01')).toBe('2026-12-31');
  });

  it('counts the days in a row ending today', () => {
    expect(streak(['2026-12-13', '2026-12-12', '2026-12-11', '2026-12-09'], '2026-12-13')).toBe(3);
  });

  it('still stands on a day with nothing finished yet, and ends after a day missed', () => {
    const days = ['2026-12-12', '2026-12-11'];
    expect(streak(days, '2026-12-13')).toBe(2);
    expect(streak(days, '2026-12-14')).toBe(0);
    expect(streak([], '2026-12-14')).toBe(0);
  });

  it('ignores repeats, order and anything not a day', () => {
    expect(streak(['2026-12-12', 'soon', '2026-12-13', '2026-12-12', ''], '2026-12-13')).toBe(2);
  });

  it('reads the finish days of done lessons only', () => {
    expect(finishDays({ a: { done: true, finishedAt: '2026-12-01' }, b: { done: false, finishedAt: '2026-12-02' }, c: { done: true }, d: undefined })).toEqual(['2026-12-01']);
    expect(finishDays(undefined)).toEqual([]);
  });

  it('dates a finished lesson by the local calendar', () => {
    const now = new Date(2026, 11, 12, 23, 30);
    expect(localDay(now)).toBe('2026-12-12');
    expect(finishLesson(emptyProgress(), 'a', 3, 4, now).lessons.a.finishedAt).toBe('2026-12-12');
  });
});
