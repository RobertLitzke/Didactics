// Days in a row: how many days running, up to today, the reader finished a
// lesson. Days are the reader's own calendar days, written "YYYY-MM-DD" as
// a lesson's `finishedAt` is (progress.ts finishLesson). A streak still counts
// on a day with no lesson yet, so it reads the same in the morning as it did
// last night; it ends once a whole day passes without one.

/** The day of `t` on the reader's own calendar, as "YYYY-MM-DD". */
export function localDay(t: Date | number = new Date()): string {
  const d = new Date(t);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** The day before a "YYYY-MM-DD" day. */
export function dayBefore(day: string): string {
  const t = Date.parse(`${day}T12:00:00Z`) - 864e5;
  return new Date(t).toISOString().slice(0, 10);
}

/**
 * How many days in a row, ending today or yesterday, appear in `days`; 0 when
 * neither does. Days in any order, repeats and anything not a date ignored.
 */
export function streak(days: Iterable<string>, today: string = localDay()): number {
  const have = new Set([...days].filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)));
  let day = have.has(today) ? today : dayBefore(today);
  let n = 0;
  while (have.has(day)) {
    n++;
    day = dayBefore(day);
  }
  return n;
}

/** The days a save's lessons were first finished, from each lesson's `finishedAt`. */
export function finishDays(lessons: Readonly<Record<string, { done?: boolean; finishedAt?: string } | undefined>> | undefined): string[] {
  return Object.values(lessons ?? {}).flatMap((l) => (l?.done && typeof l.finishedAt === 'string' ? [l.finishedAt] : []));
}
