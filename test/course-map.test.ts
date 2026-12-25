// @vitest-environment happy-dom
// The course map: lines from the tree's states, where they go, and that a tap
// closes the drawer and finds the lesson's card.

import { describe, expect, it, vi } from 'vitest';
import { courseMap, courseMapButton, courseMapData, courseMapLayout, courseMapSvg, shortLabel, showInTree, type CourseMapData } from '../src/course-map';
import { el } from '../src/dom';
import { emptyProgress, finishLesson, type Progress } from '../src/progress';
import { bridgesHere, type BridgeSite } from '../src/bridges';
import { treeView, type TreeBranch, type TreeLesson } from '../src/tree';

type L = TreeLesson & { title: string };
const LESSONS: L[] = [
  { id: 'a', n: 1, title: 'A' },
  { id: 'b', n: 2, title: 'B' },
  { id: 'c', n: 3, title: 'C' },
  { id: 'x1', n: 4, title: 'X1', branch: 'x', code: 'X1' },
  { id: 'x2', n: 5, title: 'X2', branch: 'x', code: 'X2' },
  { id: 'y1', n: 6, title: 'Y1', branch: 'y', code: 'Y1' },
  { id: 'y2', n: 7, title: 'Y2', branch: 'y', code: 'Y2', coming: true },
];
const BRANCHES: TreeBranch[] = [
  { id: 'x', title: 'The ice age floods', promise: '', from: 'a', color: 'var(--b-lichen)', prefix: 'X' },
  { id: 'y', title: 'Seattle', short: 'Sea', promise: '', from: 'a', color: 'var(--b-fir)', prefix: 'Y' },
];
const SITE: BridgeSite = {
  courses: { here: { title: 'Here', lessons: { a: 'A', b: 'B', c: 'C' } }, there: { title: 'There', lessons: {} }, br: { title: 'Br', icon: 'icons/icon.svg', lessons: { b1: 'One' } } },
  bridges: [{ id: 'br', title: 'A bridge between', short: 'Bridge', between: ['here', 'there'], promise: '', folder: 'br', in: { here: { after: 'b' } }, lessons: [{ id: 'b1', title: 'One' }, { id: 'b2', title: 'Two' }] }],
};
const done = (save: Progress, ...ids: string[]) => ids.reduce((s, id) => finishLesson(s, id, 1, 1, new Date(0)), save);

const data = (save: Progress, heard: string[] = []): CourseMapData => courseMapData({
  lessons: LESSONS, branches: BRANCHES, save, heard: (id) => heard.includes(id),
  bridges: bridgesHere(SITE, 'here', () => false, () => (id) => id === 'b1'), site: SITE,
});

describe('course map', () => {
  it('names lines by their short name or their title without "The"', () => {
    expect(shortLabel({ title: 'The ice age floods' })).toBe('Ice age floods');
    expect(shortLabel({ title: 'Seattle', short: 'Sea' })).toBe('Sea');
  });

  it('reads each lesson as done, heard, next, open or coming, and adds the bridges', () => {
    const d = data(done(emptyProgress(), 'a'), ['b', 'x1']);
    expect(d.trunk.map((l) => l.state)).toEqual(['done', 'next', 'open']);
    // Heard counts toward advice; b is still Next, x1 shows its speaker.
    expect(d.lines.find((l) => l.id === 'x')!.lessons.map((l) => l.state)).toEqual(['heard', 'open']);
    expect(d.lines.find((l) => l.id === 'y')!.lessons.map((l) => l.state)).toEqual(['open', 'coming']);
    const br = d.lines.find((l) => l.id === 'br')!;
    expect(br).toMatchObject({ bridge: true, from: 'b', label: 'Bridge', icon: '../br/icons/icon.svg' });
    expect(br.lessons.map((l) => l.state)).toEqual(['done', 'coming']);
  });

  it('never shows a speaker on the web, where nothing is heard', () => {
    const d = data(emptyProgress());
    expect([...d.trunk, ...d.lines.flatMap((l) => l.lessons)].some((l) => l.state === 'heard')).toBe(false);
    const svg = courseMapSvg(d, 320);
    expect(svg.querySelector('.cmap-speaker')).toBeNull();
  });

  it('puts branches right, one row each, opening the trunk out for a second branch, and bridges left', () => {
    const lay = courseMapLayout(data(emptyProgress()), 320);
    const x = lay.lines.find((p) => p.line.id === 'x')!;
    const y = lay.lines.find((p) => p.line.id === 'y')!;
    const br = lay.lines.find((p) => p.line.id === 'br')!;
    expect([x.fromRow, x.row, y.fromRow, y.row]).toEqual([0, 0, 0, 1]);
    expect(x.x).toBeGreaterThan(lay.trunkX);
    expect(y.x).toBeGreaterThan(x.x);
    expect(lay.trunkRows).toEqual([0, 2, 3]);
    expect([br.fromRow, br.row]).toEqual([2, 2]);
    expect(br.x).toBeLessThan(lay.trunkX);
    expect(lay.height).toBeGreaterThan(lay.y(3));
  });

  it('wraps a long branch and cuts a long label to fit', () => {
    const many: L[] = [{ id: 't', n: 1, title: 'T' }, ...Array.from({ length: 30 }, (_, i) => ({ id: `z${i}`, n: i + 2, title: `Z${i}`, branch: 'z' }))];
    const d = courseMapData({ lessons: many, branches: [{ id: 'z', title: 'A very long branch title indeed', promise: '', from: 't' }], save: emptyProgress() });
    const p = courseMapLayout(d, 300).lines[0];
    expect(p.rows).toBeGreaterThan(1);
    expect(p.pitch).toBe(11);
    expect(p.perRow * p.rows).toBeGreaterThanOrEqual(30);
    expect(p.label.endsWith('…')).toBe(true);
  });

  it('closes up the boxes of a line before it wraps it', () => {
    const some: L[] = [{ id: 't', n: 1, title: 'T' }, ...Array.from({ length: 14 }, (_, i) => ({ id: `z${i}`, n: i + 2, title: `Z${i}`, branch: 'z' }))];
    const p = courseMapLayout(courseMapData({ lessons: some, branches: [{ id: 'z', title: 'Ten', promise: '', from: 't' }], save: emptyProgress() }), 300).lines[0];
    expect(p.rows).toBe(1);
    expect(p.pitch).toBeLessThan(18.5);
    expect(p.label).toBe('Ten');
  });

  it('labels each box for screen readers and keeps coming lessons from being buttons', () => {
    const svg = courseMapSvg(data(done(emptyProgress(), 'a')), 320);
    const first = svg.querySelector('[data-go="lesson:a"]')!;
    expect(first.getAttribute('aria-label')).toBe('Lesson 1, A, done');
    expect(first.getAttribute('role')).toBe('button');
    expect(svg.querySelector('[data-go="lesson:y2"]')!.getAttribute('aria-disabled')).toBe('true');
    expect(svg.querySelector('[data-go="bridge:br:b1"]')).not.toBeNull();
  });

  it('dashes a bridge only while none of its lessons is written', () => {
    const written = courseMapSvg(data(emptyProgress()), 320);
    expect(written.querySelector('.cmap-line.is-bridge')).not.toBeNull();
    expect(written.querySelector('.cmap-line.is-bridge.is-unwritten')).toBeNull();
    const none = data(emptyProgress());
    const unwritten = { ...none, lines: none.lines.map((l) => (l.bridge ? { ...l, lessons: l.lessons.map((x) => ({ ...x, state: 'coming' as const })) } : l)) };
    expect(courseMapSvg(unwritten, 320).querySelector('.cmap-line.is-bridge.is-unwritten')).not.toBeNull();
  });

  it('opens a drawer, and a tap closes it and picks the lesson', () => {
    const pick = vi.fn();
    const map = courseMap({ data: () => data(emptyProgress()), pick });
    document.body.append(map.button);
    map.button.click();
    expect(map.drawer.isConnected).toBe(true);
    expect(map.drawer.querySelector('.cmap-count')!.textContent).toBe('0 of 6 done');
    // The key has no Listened on the web.
    expect(map.drawer.querySelector('.cmap-key')!.textContent).toBe('DoneNext');
    (map.drawer.querySelector('[data-go="lesson:x2"] .cmap-face') as Element).dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(map.drawer.isConnected).toBe(false);
    expect(pick).toHaveBeenCalledWith({ lesson: 'x2' });
    map.button.remove();
  });

  it('shows Listened in the Android app', () => {
    const map = courseMap({ data: () => data(emptyProgress(), ['b']), pick: () => {}, listening: true });
    map.open();
    expect(map.drawer.querySelector('.cmap-key')!.textContent).toContain('Listened');
    expect(map.drawer.querySelector('.cmap-count')!.textContent).toBe('0 of 6 done · 1 heard');
    map.close();
  });

  it('finds a lesson in the tree, opening its shut pill', () => {
    const tree = treeView({ lessons: LESSONS, branches: BRANCHES, save: emptyProgress(), card: (n) => el('p', {}, n.lesson.title) });
    const page = el('div', {}, tree);
    document.body.append(page);
    const rail = page.querySelector('[data-lesson="x2"]')!.closest<HTMLElement>('.tree-rail')!;
    expect(rail.hidden).toBe(true);
    expect(showInTree(page, { lesson: 'x2' })).toBe(true);
    expect(rail.hidden).toBe(false);
    expect(page.querySelector('[data-lesson="x2"]')!.classList.contains('is-flash')).toBe(true);
    expect(showInTree(page, { lesson: 'nope' })).toBe(false);
    page.remove();
  });

  it('puts its button in the top bar and takes it away again', () => {
    const bar = el('header.topbar', {}, el('div.topbar-right', {}, el('span.other')));
    document.body.append(bar);
    const page = el('div');
    const off = courseMapButton(page, { data: () => data(emptyProgress()) });
    expect(bar.querySelector('.topbar-right')!.firstElementChild!.className).toBe('cmap-button');
    off();
    expect(bar.querySelector('.cmap-button')).toBeNull();
    // A short course with no branches or bridges gets none.
    const small = courseMapData({ lessons: LESSONS.slice(0, 3), branches: [], save: emptyProgress() });
    courseMapButton(page, { data: () => small });
    expect(bar.querySelector('.cmap-button')).toBeNull();
    bar.remove();
  });
});
