// @vitest-environment happy-dom
// The lesson tree: which lesson is Next, that every written lesson opens, and the
// pills that branches fork into.

import { describe, expect, it } from 'vitest';
import { el } from '../src/dom';
import { emptyProgress, finishLesson, markDone, markNotDone, skipLesson, type Progress } from '../src/progress';
import { BRANCH_KINDS, branchKindProblems, lessonCodes, nextLesson, onward, treeProblems, treeStates, treeView, type TreeBranch, type TreeLesson } from '../src/tree';

const LESSONS: TreeLesson[] = [
  { id: 'a', n: 1 },
  { id: 'b', n: 2, needs: ['a'] },
  { id: 'c', n: 3, needs: ['b'] },
  { id: 'x1', n: 4, branch: 'x', betterAfter: ['b'] },
  { id: 'x2', n: 5, branch: 'x', needs: ['x1'], betterAfter: ['c'] },
  { id: 'x3', n: 6, branch: 'x', coming: true },
  { id: 'leaf', n: 7, branch: 'l', needs: ['c'] },
];
const BRANCHES: TreeBranch[] = [
  { id: 'x', title: 'Side trip', promise: 'Somewhere else', from: 'a', prefix: 'X' },
  { id: 'l', title: 'Afterword', promise: '', from: 'c', leaf: true },
];
const done = (save: Progress, ...ids: string[]) => ids.reduce((s, id) => finishLesson(s, id, 1, 1, new Date(0)), save);
const state = (save: Progress) => Object.fromEntries([...treeStates(LESSONS, save)].map(([id, n]) => [id, n.state]));

describe('lesson tree', () => {
  it('fits together', () => {
    expect(treeProblems(LESSONS, BRANCHES)).toEqual([]);
    expect(treeProblems([{ id: 'q', n: 1, needs: ['nope'] }], [{ id: 'z', title: '', promise: '', from: 'q' }])).toHaveLength(2);
  });

  it('opens every written lesson, says what it is better after, and makes the first ready trunk lesson Next', () => {
    expect(state(emptyProgress())).toEqual({ a: 'next', b: 'soft', c: 'soft', x1: 'soft', x2: 'soft', x3: 'coming', leaf: 'soft' });
    expect(state(done(emptyProgress(), 'a'))).toMatchObject({ a: 'done', b: 'next', x1: 'soft' });
    expect(state(done(emptyProgress(), 'a', 'b'))).toMatchObject({ c: 'next', x1: 'open', x2: 'soft' });
    // The leaf's need is named on its card; the trunk lesson just before b is not.
    const nodes = treeStates(LESSONS, emptyProgress());
    expect(nodes.get('leaf')!.missing.map((l) => l.id)).toEqual(['c']);
    expect(nodes.get('b')!.missing).toEqual([]);
  });

  it('keeps Next on a lesson whose needs are met when a later one is done out of order', () => {
    // c done first (on another device, say): Next is still a, then b.
    const save = done(emptyProgress(), 'c');
    expect(state(save)).toMatchObject({ a: 'next', b: 'soft', c: 'done' });
    expect(nextLesson(LESSONS, done(save, 'a'))?.id).toBe('b');
  });

  it('marks a lesson done without a score, and not done again from the top', () => {
    const save = markDone(emptyProgress(), 'b', new Date(1970, 0, 1));
    expect(save.lessons.b).toEqual({ done: true, best: 0, of: 0, finishedAt: '1970-01-01' });
    expect(state(save)).toMatchObject({ a: 'next', b: 'done', c: 'open' });
    // Done already: the record and its score stay.
    const scored = done(emptyProgress(), 'a');
    expect(markDone(scored, 'a', new Date()).lessons.a.best).toBe(1);
    const left = { ...scored, resume: { a: { part: 1 } } } as unknown as Progress;
    const undone = markNotDone(left, 'a');
    expect(undone.lessons.a).toBeUndefined();
    expect(undone.resume.a).toBeUndefined();
    expect(markNotDone(skipLesson(emptyProgress(), 'a'), 'a').lessons.a).toBeUndefined();
  });

  it('counts a skipped lesson as passed, and moves Next onto a branch once the trunk is done', () => {
    const save = skipLesson(done(emptyProgress(), 'a', 'b'), 'c');
    expect(state(save)).toMatchObject({ c: 'skipped', x1: 'next', leaf: 'open' });
    expect(nextLesson(LESSONS, done(save, 'x1', 'leaf'))?.id).toBe('x2');
    expect(nextLesson(LESSONS, done(save, 'x1', 'x2', 'leaf'))).toBeUndefined();
  });

  it('draws the trunk with a pill after the lesson a branch forks from, and the pill holding Next open', () => {
    const save = done(emptyProgress(), 'a', 'b', 'c');
    const view = treeView({ lessons: LESSONS, branches: BRANCHES, save, card: (n) => el('span', {}, `${n.lesson.id}:${n.state}`) });
    const top = [...view.children].map((li) => li.className);
    expect(top).toEqual(['tree-node is-done', 'tree-fork', 'tree-node is-done', 'tree-node is-done', 'tree-fork tree-leaf']);
    const pill = view.querySelector('.tree-pill')!;
    expect(pill.getAttribute('aria-expanded')).toBe('true');
    expect(pill.textContent).toContain('0/3');
    (pill as HTMLButtonElement).click();
    expect(pill.getAttribute('aria-expanded')).toBe('false');
    expect((view.querySelector('.tree-fork .tree-rail') as HTMLElement).hidden).toBe(true);
  });

  it('tints a branch with its own colour, so its done lessons take that colour, and leaves one without alone', () => {
    const branches = [{ ...BRANCHES[0], color: 'var(--violet)' }, BRANCHES[1]];
    const view = treeView({ lessons: LESSONS, branches, save: emptyProgress(), card: () => null });
    const [fork, leaf] = [...view.querySelectorAll<HTMLElement>('.tree-fork')];
    expect(fork.className).toBe('tree-fork tree-tinted');
    expect(fork.style.getPropertyValue('--branch')).toBe('var(--violet)');
    expect(leaf.className).toBe('tree-fork tree-leaf');
  });

  it('names branch lessons by their prefix, and leaves the trunk lesson just before out of what a lesson waits for', () => {
    const codes = lessonCodes(LESSONS, BRANCHES);
    expect([...codes.values()]).toEqual(['1', '2', '3', 'X1', 'X2', 'X3', '7']);
    const nodes = treeStates(LESSONS, emptyProgress());
    expect(nodes.get('c')!.missing).toEqual([]);
    expect(nodes.get('x2')!.missing.map((l) => l.id)).toEqual(['x1']);
  });

  it('keeps a pill shut when Next is elsewhere', () => {
    const view = treeView({ lessons: LESSONS, branches: BRANCHES, save: emptyProgress(), card: () => null });
    expect(view.querySelector('.tree-pill')!.getAttribute('aria-expanded')).toBe('false');
    expect(view.querySelector('.is-next .tree-dot')!.textContent).toBe('1');
  });

  it('says where to go from the end of a lesson: the next on its line, and the branches that fork there', () => {
    const go = (id: string, save: Progress = emptyProgress(), open?: (l: TreeLesson) => boolean) => {
      const o = onward(LESSONS, BRANCHES, id, save, open);
      return { next: o.next?.id, branches: o.branches.map((f) => `${f.branch.id}:${f.first.id}`) };
    };
    expect(go('a', done(emptyProgress(), 'a'))).toEqual({ next: 'b', branches: ['x:x1'] });
    expect(go('b', done(emptyProgress(), 'a', 'b'))).toEqual({ next: 'c', branches: [] });
    // Along a branch, then off its end (x3 is not written) to the tree's Next.
    expect(go('x1')).toEqual({ next: 'x2', branches: [] });
    expect(go('x2', done(emptyProgress(), 'a', 'x1', 'x2'))).toEqual({ next: 'b', branches: [] });
    // The trunk's end: the leaf is offered as a branch, so it is not Next as well.
    expect(go('c', done(emptyProgress(), 'a', 'b', 'c', 'x1', 'x2'))).toEqual({ next: undefined, branches: ['l:leaf'] });
    // Everything done: nowhere further.
    expect(go('leaf', done(emptyProgress(), 'a', 'b', 'c', 'x1', 'x2', 'leaf'))).toEqual({ next: undefined, branches: [] });
    // A lesson the app cannot open is not offered.
    expect(go('a', done(emptyProgress(), 'a'), (l) => l.id !== 'x1')).toEqual({ next: 'b', branches: [] });
    expect(go('nope')).toEqual({ next: undefined, branches: [] });
  });
});

describe('branch kinds', () => {
  it('takes a colour from its own family, and draws its glyph on the pill', () => {
    const ok: TreeBranch[] = [
      { id: 'w', title: 'Whidbey', promise: '', from: 'a', kind: 'local', color: 'var(--b-sound)' },
      { id: 'p', title: 'People', promise: '', from: 'a', kind: 'people', color: 'var(--b-madder)' },
      { id: 'o', title: 'Old style', promise: '', from: 'a', color: 'var(--teal)' },
    ];
    expect(branchKindProblems(ok)).toEqual([]);
    expect(branchKindProblems([{ id: 'w', title: '', promise: '', from: 'a', kind: 'local', color: 'var(--b-gold)' }])).toHaveLength(1);
    expect(branchKindProblems([{ id: 'w', title: '', promise: '', from: 'a', kind: 'local' }])).toHaveLength(1);
    for (const k of Object.values(BRANCH_KINDS)) expect(k.shades.length).toBeGreaterThan(0);
    const lessons: TreeLesson[] = [{ id: 'a', n: 1 }, { id: 'w1', n: 2, branch: 'w' }];
    const tree = treeView({ lessons, branches: [ok[0]], save: emptyProgress(), card: () => el('span') });
    expect(tree.querySelector('.tree-pill-title .branch-glyph')!.getAttribute('aria-label')).toBe('Pacific Northwest');
  });
});

