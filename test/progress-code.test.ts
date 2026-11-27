// @vitest-environment happy-dom
// The progress code: which lessons are done, carried to another device in a
// few letters. It reads back to the same lessons, survives the reader's
// typing, refuses a typo or another version's code, and only ever adds.

import { describe, expect, it } from 'vitest';
import { emptyProgress, finishLesson } from '../src/progress';
import { applyDone, cleanCode, progressCode, readProgressCode } from '../src/progress-code';
import { createStore } from '../src/store';
import { loadCode, progressLinkView } from '../src/settings';

const LESSONS = Array.from({ length: 23 }, (_, i) => ({ id: `lesson-${String.fromCharCode(97 + i)}` }));
const done = (...ids: string[]) => ids.reduce((s, id) => finishLesson(s, id, 2, 3, new Date(0)), emptyProgress());

describe('progress code', () => {
  it('reads back to the lessons that were done', () => {
    const save = done('lesson-a', 'lesson-c', 'lesson-w');
    const code = progressCode(LESSONS, save);
    expect(code).toMatch(/^[0-9A-Z]{4}(-[0-9A-Z]{1,4})*$/);
    expect(cleanCode(code).length).toBeLessThanOrEqual(2 + Math.ceil(23 / 5));
    expect(readProgressCode(LESSONS, code)).toEqual({ ok: true, done: ['lesson-a', 'lesson-c', 'lesson-w'] });
    // Lesson order does not matter, only the set of ids.
    expect(readProgressCode([...LESSONS].reverse(), code)).toEqual({ ok: true, done: ['lesson-a', 'lesson-c', 'lesson-w'] });
  });

  it('is empty with nothing done, and reads as typed by hand', () => {
    expect(progressCode(LESSONS, emptyProgress())).toBe('');
    const code = progressCode(LESSONS, done('lesson-b'));
    const typed = ` ${code.toLowerCase().replace(/-/g, ' ').replace(/1/g, 'l').replace(/0/g, 'o')} `;
    expect(readProgressCode(LESSONS, typed)).toEqual({ ok: true, done: ['lesson-b'] });
  });

  it('refuses a typo and a code made over other lessons', () => {
    const code = cleanCode(progressCode(LESSONS, done('lesson-a', 'lesson-k')));
    const typo = code.slice(0, 3) + (code[3] === 'Z' ? 'Y' : 'Z') + code.slice(4);
    expect(readProgressCode(LESSONS, typo)).toEqual({ ok: false, why: 'check' });
    expect(readProgressCode([...LESSONS, { id: 'new-one' }], code)).toEqual({ ok: false, why: 'check' });
    expect(readProgressCode(LESSONS, 'AB')).toEqual({ ok: false, why: 'empty' });
    expect(readProgressCode(LESSONS, 'UUUU')).toEqual({ ok: false, why: 'letters' });
  });

  it('only adds: scores done here stay, and nothing is undone', () => {
    const here = done('lesson-a');
    const out = applyDone(here, ['lesson-a', 'lesson-b'], new Date(0));
    expect(out.lessons['lesson-a']).toEqual(here.lessons['lesson-a']);
    expect(out.lessons['lesson-b']).toMatchObject({ done: true, of: 0 });
  });

  it('loads from Settings and from a link, after the reader says so', () => {
    localStorage.clear();
    const store = createStore({ key: 'test.save', empty: () => emptyProgress(), migrate: () => emptyProgress() });
    const code = progressCode(LESSONS, done('lesson-d', 'lesson-e'));
    expect(loadCode(store, LESSONS, 'nonsense')).toBe(false);
    expect(loadCode(store, LESSONS, code)).toBe(true);
    expect(store.get().lessons['lesson-d']?.done).toBe(true);

    store.set(emptyProgress());
    const root = document.createElement('div');
    let went = '';
    progressLinkView({ store, lessons: LESSONS, appName: 'Test' })(root, { params: { code }, navigate: () => {}, replace: (p) => (went = p) });
    expect(root.textContent).toContain('marks 2 lessons');
    expect(store.get().lessons['lesson-d']).toBeUndefined();
    [...root.querySelectorAll('button')].find((b) => b.textContent === 'Mark them done')!.click();
    expect(store.get().lessons['lesson-e']?.done).toBe(true);
    expect(went).toBe('/home');
  });
});
