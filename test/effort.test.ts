// @vitest-environment happy-dom
// A lesson's estimated minutes and labs (effort.ts), and its badge on a card (effort-badge.ts).

import { describe, expect, it } from 'vitest';
import { countWords, effortLine, lessonEffort, minutesFrom } from '../src/effort';
import { effortBadge } from '../src/effort-badge';
import { emptyProgress } from '../src/progress';
import { lessonSignature } from '../src/resume';

const words = (n: number) => Array.from({ length: n }, () => 'word').join(' ');
const lesson = {
  id: 'l',
  parts: [
    { title: 'One', blocks: [{ type: 'text', text: words(360) }, { type: 'interactive_diagram', id: 'a', caption: '', task: '' }] },
    { title: 'Two', blocks: [{ type: 'key_ideas', title: '', points: [words(90), words(90)] }, { type: 'diagram', id: 'b', caption: '' }, { type: 'interactive_diagram', id: 'c', caption: '' }] },
    { title: 'Check', blocks: [{ type: 'quiz', id: 'q', caption: '' }] },
  ],
};

describe('lesson effort', () => {
  it('counts words without markup or footnote marks', () => {
    expect(countWords('Air *cools* as it <b>rises</b>.[^1]')).toBe(5);
    expect(countWords(undefined)).toBe(0);
  });

  it('gives minutes per part (180 words a minute, 2 a lab, half a still, 2 a quiz) and counts the labs', () => {
    const e = lessonEffort(lesson);
    expect(e.parts).toEqual([4, 3.5, 2]);
    expect(e.labs).toBe(2);
    expect(minutesFrom(e)).toBe(9.5);
    expect(effortLine(e)).toBe('~10 min · 2 labs');
    expect(effortLine(e, 1)).toBe('~6 min left');
    expect(effortLine({ parts: [0.2], labs: 1 })).toBe('~1 min · 1 lab');
    expect(effortLine({ parts: [5], labs: 0 })).toBe('~5 min');
  });

  it('badges a card with the whole lesson, or what is left from the part the reader left it at', () => {
    const save = emptyProgress();
    expect(effortBadge(save, lesson)!.textContent).toBe('~10 min · 2 labs');
    save.resume.l = { v: 1, sig: lessonSignature(lesson as never), part: 2, done: [], scores: {} } as never;
    expect(effortBadge(save, lesson)!.textContent).toBe('~2 min left');
    expect(effortBadge(save, { id: 'none' })).toBeNull();
  });
});
