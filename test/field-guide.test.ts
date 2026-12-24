// @vitest-environment happy-dom
// The field guide (field-guide.ts): every lesson done adds its summary, by
// trunk and branch, with the figures marked "guide": true.

import { describe, expect, it } from 'vitest';
import { defineCourse } from '../src/app';
import { lessonShapeProblems } from '../src/blocks';
import { el } from '../src/dom';
import { fieldGuideBody, guideFigures, guideGroups, inGuide, plateNumbers } from '../src/field-guide';
import { prose, type Lesson } from '../src/lesson';
import { emptyProgress, markDone, skipLesson, type Progress } from '../src/progress';
import { createStore } from '../src/store';
import type { TreeBranch } from '../src/tree';

globalThis.IntersectionObserver ??= class { observe() {} disconnect() {} } as unknown as typeof IntersectionObserver;

type L = Lesson & { branch?: string };
const lesson = (id: string, n: number, more: Partial<L> = {}): L => ({
  id, n, title: `About ${id}`, teaches: id, summary: [`**${id} lead.** One sentence on ${id}.`],
  parts: [{ title: 'One', blocks: [
    { type: 'text', text: 'Hi.' },
    { type: 'diagram', id: 'still', caption: `Still of ${id}` },
    { type: 'diagram', id: 'rock', caption: `Rock of ${id}`, guide: true },
    { type: 'quiz', id: 'check', caption: 'Check' },
  ] }],
  ...more,
});
const LESSONS: L[] = [
  lesson('a', 1), lesson('b', 2), lesson('c', 3),
  lesson('p1', 101, { branch: 'p', code: 'P1' }), lesson('p2', 102, { branch: 'p', code: 'P2' }),
  lesson('w1', 201, { branch: 'w', code: 'W1' }),
  { ...lesson('soon', 4), parts: [], coming: true },
];
const BRANCHES: TreeBranch[] = [
  { id: 'w', title: 'West', promise: 'Out west', from: 'c', color: '#0a0' },
  { id: 'p', title: 'Peaks', promise: 'Up high', from: 'a', color: '#a00' },
];
const rock = Object.assign(() => ({ node: el('div.rock', {}, 'a rock') }), {});
const figures = { rock, still: () => ({ node: el('div.still') }), check: () => ({ node: el('div') }) };
const done = (...ids: string[]) => ids.reduce((s, id) => markDone(s, id, new Date('2026-11-27')), emptyProgress());
const store = (save: Progress) => {
  localStorage.clear();
  const s = createStore({ key: 'fg.save', empty: () => emptyProgress(), migrate: (raw) => raw as Progress });
  s.set(save);
  return s;
};

describe('the field guide', () => {
  it('counts lessons marked done, not skipped ones or ones not yet written', () => {
    const save = skipLesson(done('a', 'soon'), 'b');
    expect(inGuide(save, LESSONS[0])).toBe(true);
    expect(inGuide(save, LESSONS[1])).toBe(false);
    expect(inGuide(save, LESSONS[6])).toBe(false);
  });

  it('groups the trunk first, then the branches the reader has started in the order the trunk reaches them', () => {
    const groups = guideGroups(LESSONS, BRANCHES, done('b', 'w1', 'p2'));
    expect(groups.map((g) => g.branch?.id ?? 'trunk')).toEqual(['trunk', 'p', 'w']);
    expect(groups[0].done.map((l) => l.id)).toEqual(['b']);
    expect(groups[0].waiting.map((l) => l.id)).toEqual(['a', 'c']);
    expect(groups[1].waiting.map((l) => l.id)).toEqual(['p1']);
    expect(guideGroups(LESSONS, BRANCHES, done('a')).map((g) => g.branch?.id ?? 'trunk')).toEqual(['trunk']);
  });

  it('takes only the figures marked for the guide', () => {
    expect(guideFigures(LESSONS[0]).map((b) => b.id)).toEqual(['rock']);
  });

  it('shows each lesson done with its summary and its marked figure, and nothing else', () => {
    const { node, close } = fieldGuideBody({ title: 'Rocks', lessons: LESSONS, branches: BRANCHES, store: store(done('a', 'p1')), prose: (t) => prose(t, {}), figures });
    const lessons = [...node.querySelectorAll('.fg-lesson')];
    expect(lessons.map((l) => l.querySelector('.fg-code')!.textContent)).toEqual(['Lesson 1', 'Lesson P1']);
    expect(lessons[0].querySelector('.fg-points b')!.textContent).toBe('a lead.');
    expect(lessons[0].querySelector('a')!.getAttribute('href')).toBe('#/lesson/a');
    expect(lessons[0].querySelectorAll('.rock')).toHaveLength(1);
    expect(lessons[0].querySelector('.still')).toBeNull();
    expect(node.querySelector('.fg-branch')!.getAttribute('style')).toContain('#a00');
    expect(node.querySelector('.fg-waiting')!.textContent).toBe('2 lessons on the trunk still to come.');
    expect(node.textContent).toContain('2 of 6');
    expect(node.querySelector('.fg-actions button')!.textContent).toBe('Print or save as PDF');
    close();
  });

  it('says how it fills in, and offers the next lesson, before anything is done', () => {
    const { node } = fieldGuideBody({ title: 'Rocks', lessons: LESSONS, branches: BRANCHES, store: store(emptyProgress()), prose: (t) => prose(t, {}), figures });
    expect(node.querySelector('.fg-lesson')).toBeNull();
    expect(node.querySelector('.fg-actions')).toBeNull();
    expect(node.querySelector('.fg-empty')!.textContent).toContain('Nothing here yet');
    expect(node.querySelector('.fg-empty a')!.getAttribute('href')).toBe('#/lesson/a');
  });

  it('is a page in every course, in the menu before the encyclopedia and Review, unless turned off', async () => {
    document.body.innerHTML = '<div id="app"></div>';
    location.hash = '';
    defineCourse({ id: 'fg', title: 'Rocks', lessons: LESSONS, branches: BRANCHES, figures, prose: (t) => prose(t, {}), menu: ['/home', '/review', '/settings'] });
    await new Promise((r) => setTimeout(r, 0));
    expect([...document.querySelectorAll('.navmenu nav a')].map((a) => a.textContent)).toEqual(['Home', 'Field guide', 'Review', 'Settings']);
    location.hash = '#/field-guide';
    await new Promise((r) => setTimeout(r, 0));
    expect(document.querySelector('.field-guide h1')!.textContent).toBe('Field guide');

    document.body.innerHTML = '<div id="app"></div>';
    location.hash = '';
    defineCourse({ id: 'fg2', title: 'Rocks', lessons: LESSONS, figures, prose: (t) => prose(t, {}), fieldGuide: false });
    await new Promise((r) => setTimeout(r, 0));
    expect([...document.querySelectorAll('.navmenu nav a')].map((a) => a.textContent)).not.toContain('Field guide');
  });

  it('refuses a "guide" mark on a quiz, or one that is not true or false', () => {
    const raw = (b: object) => ({ id: 'x', title: 'X', parts: [{ title: 'P', blocks: [b] }] });
    expect(lessonShapeProblems(raw({ type: 'diagram', id: 'rock', caption: 'R', guide: true }), 'x')).toEqual([]);
    expect(lessonShapeProblems(raw({ type: 'quiz', id: 'check', caption: 'C', guide: true }), 'x')[0]).toContain('cannot go in the field guide');
    expect(lessonShapeProblems(raw({ type: 'diagram', id: 'rock', caption: 'R', guide: 'yes' }), 'x')[0]).toContain('"guide" should be true or false');
  });

  describe('with plates', () => {
    const plate = (id: string) => ({ draw: 'card', options: { name: id }, title: `The ${id} plate`, keep: [`**Keep ${id}.** For good.`], story: `The story of ${id}.` });
    const PLATED: L[] = [lesson('a', 1, { plate: plate('a') }), lesson('b', 2), lesson('c', 3, { plate: plate('c') }), lesson('p1', 101, { branch: 'p', code: 'P1', plate: plate('p1') }), { ...lesson('soon', 4, { plate: plate('soon') }), parts: [], coming: true }];
    const plates = { card: (o: Record<string, unknown>) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('data-name', String(o.name)); return s; } };

    it('numbers the written lessons that have a plate, in the course order', () => {
      expect([...plateNumbers(PLATED)]).toEqual([['a', 1], ['c', 2], ['p1', 3]]);
    });

    it('shows a done lesson with a plate as its drawing and the lines to keep, others by their summary', () => {
      const { node } = fieldGuideBody({ title: 'Rocks', lessons: PLATED, branches: BRANCHES, store: store(done('a', 'b', 'p1')), prose: (t) => prose(t, {}), figures, plates });
      const a = node.querySelector('#fg-a')!;
      expect(a.classList.contains('fg-plate')).toBe(true);
      expect(a.querySelector('.fg-code')!.textContent).toBe('Plate 1');
      expect(a.querySelector('h3')!.textContent).toBe('The a plate');
      expect(a.querySelector('.fg-plate-art svg')!.getAttribute('data-name')).toBe('a');
      expect(a.querySelector('.fg-keep')!.textContent).toContain('Keep a.');
      expect(a.querySelector('.fg-points')).toBeNull();
      expect(a.querySelector('.fg-from')!.textContent).toContain('The story of a.');
      expect(a.querySelector('.fg-from a')!.getAttribute('href')).toBe('#/lesson/a');
      expect(a.querySelector('.rock')).not.toBeNull();
      expect(node.querySelector('#fg-b')!.querySelector('.fg-points')).not.toBeNull();
      expect(node.querySelector('#fg-p1 .fg-code')!.textContent).toBe('Plate 3');
      expect(node.classList.contains('fg-book')).toBe(true);
    });

    it('lists every plate at the top, the ones not yet earned as empty frames', () => {
      const { node } = fieldGuideBody({ title: 'Rocks', lessons: PLATED, branches: BRANCHES, store: store(done('a', 'p1')), prose: (t) => prose(t, {}), figures, plates });
      const thumbs = [...node.querySelectorAll('.fg-contents li')];
      expect(node.querySelector('.fg-contents-title')!.textContent).toBe('Plates: 2 of 3');
      expect(thumbs.map((t) => t.classList.contains('fg-locked'))).toEqual([false, true, false]);
      expect(thumbs[1].querySelector('svg')).toBeNull();
      expect(thumbs[0].querySelector('svg')).not.toBeNull();
    });

    it('ignores plates when the course draws none, and shows a lesson whose drawing is missing without one', () => {
      const off = fieldGuideBody({ title: 'Rocks', lessons: PLATED, store: store(done('a')), prose: (t) => prose(t, {}), figures }).node;
      expect(off.querySelector('.fg-plate')).toBeNull();
      expect(off.querySelector('.fg-contents')).toBeNull();
      const missing = fieldGuideBody({ title: 'Rocks', lessons: PLATED, store: store(done('a')), prose: (t) => prose(t, {}), figures, plates: {} }).node;
      expect(missing.querySelector('#fg-a .fg-plate-art')!.children.length).toBe(0);
      expect(missing.querySelector('#fg-a .fg-keep')).not.toBeNull();
    });

    it('checks a plate in a lesson file', () => {
      const raw = (p: unknown) => ({ id: 'x', title: 'X', parts: [], plate: p });
      expect(lessonShapeProblems(raw({ draw: 'card', title: 'T', keep: ['k'] }), 'x')).toEqual([]);
      expect(lessonShapeProblems(raw({ title: 'T', keep: ['k'] }), 'x')[0]).toContain('"draw"');
      expect(lessonShapeProblems(raw({ draw: 'card', title: 'T', keep: [] }), 'x')[0]).toContain('"keep"');
      expect(lessonShapeProblems(raw({ draw: 'card', title: 'T', keep: ['k'], options: [] }), 'x')[0]).toContain('"options"');
    });
  });
});
