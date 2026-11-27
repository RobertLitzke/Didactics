// A progress code: which lessons are done, in a dozen letters, to carry from
// one device to another without accounts or files. Settings shows this
// device's code and a link that holds it; typing the code (or opening the
// link) on another device marks those lessons done there too. Loading a code
// only ever adds: a lesson done on either device ends up done on both, and
// scores, places kept and review cards stay where they are (the save file in
// Settings carries those).
//
// The code is a bit for each of the course's lessons (sorted by id, the
// unwritten ones too, so writing a lesson does not change anyone's code),
// in Crockford's base 32 (no I, L, O or U; read case-blind, with I and L as
// 1 and O as 0), after two letters of check over the lesson list and the
// bits. A typo, or a code from a version of the course with other lessons,
// fails the check instead of marking the wrong lessons.

import { markDone, type Progress } from './progress';

const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

/** What a code is made over: the course's lessons, written or to come. */
export interface CodeLesson {
  id: string;
}

const sortedIds = (lessons: readonly CodeLesson[]): string[] => [...new Set(lessons.map((l) => l.id))].sort();

/** Ten bits of check over the lesson list and the data letters (FNV-1a, folded). */
function check(ids: readonly string[], data: string): string {
  let h = 0x811c9dc5;
  for (const ch of `${ids.join(',')}|${data}`) {
    h ^= ch.codePointAt(0)!;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  const ten = (h ^ (h >>> 10) ^ (h >>> 20)) & 0x3ff;
  return ALPHABET[ten >> 5] + ALPHABET[ten & 31];
}

/** Groups of four letters, as people read a code aloud or copy it by hand. */
const grouped = (s: string): string => s.match(/.{1,4}/g)!.join('-');

/** This save's code: the lessons done, or '' when none is. */
export function progressCode(lessons: readonly CodeLesson[], save: Pick<Progress, 'lessons'>): string {
  const ids = sortedIds(lessons);
  const bits = ids.map((id) => save.lessons[id]?.done === true);
  if (!bits.some(Boolean)) return '';
  let data = '';
  for (let i = 0; i < bits.length; i += 5) {
    let v = 0;
    for (let j = 0; j < 5; j++) v = (v << 1) | (bits[i + j] ? 1 : 0);
    data += ALPHABET[v];
  }
  data = data.replace(/0+$/, '');
  return grouped(check(ids, data) + data);
}

/** The code as typed, in its plain form: upper case, I and L as 1, O as 0, no spaces or dashes. */
export function cleanCode(typed: string): string {
  return typed.toUpperCase().replace(/[IL]/g, '1').replace(/O/g, '0').replace(/[^0-9A-Z]/g, '');
}

export type CodeRead = { ok: true; done: string[] } | { ok: false; why: 'empty' | 'letters' | 'check' };

/** The lessons a code says are done, or why it can't be read. */
export function readProgressCode(lessons: readonly CodeLesson[], typed: string): CodeRead {
  const code = cleanCode(typed);
  if (code.length < 3) return { ok: false, why: 'empty' };
  if ([...code].some((c) => !ALPHABET.includes(c))) return { ok: false, why: 'letters' };
  const ids = sortedIds(lessons);
  const data = code.slice(2);
  if (code.slice(0, 2) !== check(ids, data) || data.length > Math.ceil(ids.length / 5)) return { ok: false, why: 'check' };
  const done: string[] = [];
  [...data].forEach((c, i) => {
    const v = ALPHABET.indexOf(c);
    for (let j = 0; j < 5; j++) if (v & (16 >> j) && ids[i * 5 + j]) done.push(ids[i * 5 + j]);
  });
  return { ok: true, done };
}

/** Mark each of `done` done in the save, leaving every lesson already done as it was. */
export function applyDone<S extends Progress>(save: S, done: readonly string[], now: Date): S {
  return done.reduce((s, id) => markDone(s, id, now), save);
}

/** What a reader is told when a code does not read. */
export function codeProblem(why: 'empty' | 'letters' | 'check'): string {
  return why === 'empty' ? 'Type the code from your other device.'
    : why === 'letters' ? 'That code has letters a progress code never uses. Check it against the other device.'
      : 'That code does not fit this course. Check it, and make sure both devices have the latest version (the menu’s Check for updates), then make a new code.';
}
