// The lessons as a tree, for the home page. A trunk of lessons runs down the
// page in order; each branch forks off the trunk lesson it grows from, as a
// pill that opens into its own rail of lessons. A branch of one lesson (a
// leaf) hangs off its trunk lesson without a pill.
//
// Every written lesson opens, in any order: a reader may have done the
// earlier ones on another device, or know them already. What a lesson builds
// on is said per lesson, as advice: `needs` (what it rests on) and
// `betterAfter` (what helps). Both make the lesson "soft", and its card says
// what to do first. Exactly one lesson is Next: the first trunk lesson not yet
// passed whose needs are, or once the trunk is done, the first branch lesson
// with everything before it passed. The app draws each lesson's card; this
// draws the tree around them.

import { el, svg, type Child } from './dom';
import { passed, type Progress } from './progress';
import { lessonStatus, type StatusLesson } from './status';

export interface TreeLesson {
  id: string;
  /** Shown in the lesson's dot. */
  n: number | string;
  /** The branch it is on; left out for the trunk. */
  branch?: string;
  /** Lessons it rests on. It still opens without them; Next waits for them. */
  needs?: readonly string[];
  /** Lessons that help if done first; the lesson opens without them. */
  betterAfter?: readonly string[];
  /** Not written yet: shown, never opened. */
  coming?: boolean;
  /** Its name in the tree, such as "P2", in place of `n`; see lessonCodes. */
  code?: string;
}

export interface TreeBranch {
  id: string;
  title: string;
  /** Its name on the course map (course-map.ts), one or two words. Default: the title without a leading "The". */
  short?: string;
  /** One line on the pill: what the branch answers. */
  promise: string;
  /** The trunk lesson it forks after. */
  from: string;
  /**
   * A CSS colour for the pill and its rail. With a `kind`, one of that kind's
   * shades from kit.css (BRANCH_KINDS lists them), such as var(--b-fir).
   */
  color?: string;
  /** What sort of branch it is, the same in every course: shown by a glyph and by its family of colours. */
  kind?: BranchKind;
  /** One lesson hung off the trunk, with no pill. */
  leaf?: boolean;
  /**
   * Letters its lessons are named by, like a course code: prefix "P" makes them
   * P1, P2, P3 in branch order, so a branch's lessons are not mistaken for the
   * trunk's next ones. Left out, they keep their `n`.
   */
  prefix?: string;
}

/** The sorts of branch, shared by every course. */
export type BranchKind = 'local' | 'people' | 'hands-on' | 'further' | 'bridge';

/**
 * Each kind of branch: its name, a glyph drawn in a 12-unit square, and the
 * shades (kit.css tokens --b-<shade>) its branches take their colour from, so
 * a colour family means the same kind of branch in every course.
 */
export const BRANCH_KINDS: Readonly<Record<BranchKind, { label: string; glyph: string; shades: readonly string[] }>> = {
  local: {
    label: 'Pacific Northwest',
    glyph: 'M6 .5a4 4 0 0 0-4 4c0 3 4 7 4 7s4-4 4-7a4 4 0 0 0-4-4zm0 5.6a1.6 1.6 0 1 1 0-3.2 1.6 1.6 0 0 1 0 3.2z',
    shades: ['sound', 'fir', 'moss', 'lichen'],
  },
  people: {
    label: 'People and places',
    glyph: 'M4 1.4a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM8.6 2.6a1.6 1.6 0 1 1 0 3.2 1.6 1.6 0 0 1 0-3.2zM.6 11c0-2.4 1.5-4.2 3.4-4.2S7.4 8.6 7.4 11zM7.6 11c0-1.4-.4-2.6-1-3.4.6-.5 1.3-.8 2-.8 1.6 0 2.8 1.6 2.8 4.2z',
    shades: ['madder', 'plum', 'clay'],
  },
  'hands-on': {
    label: 'Hands-on',
    glyph: 'M2 6.5V3a.9.9 0 0 1 1.8 0v2.4V1.6a.9.9 0 0 1 1.8 0v3.6V1.2a.9.9 0 0 1 1.8 0v4V2.2a.9.9 0 0 1 1.8 0v5.4c1-.9 1.8-1.4 2.4-.8.5.5-.6 1.6-1.6 2.8C8.8 11 7.6 11.6 6 11.6c-2.4 0-4-1.6-4-4z',
    shades: ['violet'],
  },
  further: {
    label: 'Further',
    glyph: 'M1 6h7.2L5.4 3.2l1.1-1.1 4.7 4.7-4.7 4.7-1.1-1.1 2.8-2.8H1z',
    shades: ['gold', 'ember', 'ice', 'moon', 'sky', 'sand'],
  },
  bridge: {
    label: 'Bridge to another course',
    glyph: 'M0 3.6h12V5h-1v6H9.4V8.4a3.4 3.4 0 0 0-6.8 0V11H1V5H0z',
    shades: ['bridge'],
  },
};

/** A branch kind's glyph, in the text's colour and named for screen readers, or nothing for a branch with no kind. */
export function branchGlyph(kind: BranchKind | undefined): SVGElement | null {
  const k = kind && BRANCH_KINDS[kind];
  if (!k) return null;
  const title = svg('title');
  title.textContent = k.label;
  return svg('svg', { class: 'branch-glyph', viewBox: '0 0 12 12', role: 'img', 'aria-label': k.label }, title, svg('path', { d: k.glyph }));
}

/** Problems with the branches' kinds and colours, for a course's content test. */
export function branchKindProblems(branches: readonly TreeBranch[]): string[] {
  const out: string[] = [];
  for (const b of branches) {
    if (!b.kind) continue;
    const k = BRANCH_KINDS[b.kind];
    if (!k) { out.push(`branch ${b.id}: unknown kind "${String(b.kind)}"`); continue; }
    const shade = /^var\(--b-([a-z]+)\)$/.exec(b.color ?? '')?.[1];
    if (!shade || !k.shades.includes(shade)) out.push(`branch ${b.id}: a ${b.kind} branch takes one of ${k.shades.map((s) => `var(--b-${s})`).join(', ')}, not ${b.color ?? 'no colour'}`);
  }
  return out;
}

/** Each lesson's name in the tree, by id: its `n` on the trunk, its branch's prefix and place on a branch that has one. */
export function lessonCodes(lessons: readonly TreeLesson[], branches: readonly TreeBranch[]): Map<string, string> {
  const out = new Map<string, string>();
  const count = new Map<string, number>();
  for (const l of lessons) {
    const prefix = l.branch ? branches.find((b) => b.id === l.branch)?.prefix : undefined;
    if (!prefix) {
      out.set(l.id, String(l.n));
      continue;
    }
    const i = (count.get(prefix) ?? 0) + 1;
    count.set(prefix, i);
    out.set(l.id, `${prefix}${i}`);
  }
  return out;
}

/** Where a lesson stands. Every state but `coming` opens; `soft` has lessons it is better after (`missing` or `wanting`). */
export type TreeState = 'done' | 'skipped' | 'next' | 'open' | 'soft' | 'coming';

export interface TreeNode<L extends TreeLesson> {
  lesson: L;
  state: TreeState;
  /** Its `needs` not yet passed, leaving out the trunk lesson just before it (the trunk says that by its order). */
  missing: L[];
  /** Its `betterAfter` lessons not yet passed. */
  wanting: L[];
}

/**
 * Every lesson's state, by id. `heard` names lessons listened to as episodes
 * in the Android app: they count as met for `needs` and `betterAfter`, which
 * are advice, but are not done.
 */
export function treeStates<L extends TreeLesson>(lessons: readonly L[], save: Progress, heard: (id: string) => boolean = () => false): Map<string, TreeNode<L>> {
  const byId = new Map(lessons.map((l) => [l.id, l]));
  const unmet = (ids: readonly string[] | undefined) => (ids ?? []).filter((id) => !passed(save, id) && !heard(id)).map((id) => byId.get(id)).filter((l): l is L => l !== undefined);
  const out = new Map<string, TreeNode<L>>();
  const trunk = lessons.filter((l) => !l.branch);
  /** Lessons whose `needs` are all passed: Next is one of these while there are any. */
  const ready = new Set<string>();
  for (const lesson of lessons) {
    const missing = unmet(lesson.needs);
    const wanting = unmet(lesson.betterAfter);
    const rec = save.lessons[lesson.id];
    const state: TreeState = rec?.done ? 'done'
      : rec?.skipped ? 'skipped'
        : lesson.coming ? 'coming'
          : missing.length || wanting.length ? 'soft'
            : 'open';
    const before = lesson.branch ? undefined : trunk[trunk.indexOf(lesson) - 1];
    out.set(lesson.id, { lesson, state, missing: missing.filter((l) => l !== before), wanting });
    if (!missing.length) ready.add(lesson.id);
  }
  const free = (l: L) => ['open', 'soft'].includes(out.get(l.id)!.state);
  const next = lessons.find((l) => !l.branch && free(l) && ready.has(l.id))
    ?? lessons.find((l) => l.branch && out.get(l.id)!.state === 'open')
    ?? lessons.find((l) => l.branch && free(l) && ready.has(l.id))
    ?? lessons.find(free);
  if (next) out.get(next.id)!.state = 'next';
  return out;
}

/** The lesson that is Next, if any. */
export function nextLesson<L extends TreeLesson>(lessons: readonly L[], save: Progress): L | undefined {
  return [...treeStates(lessons, save).values()].find((n) => n.state === 'next')?.lesson;
}

/** Where a reader can go from the end of a lesson: the next lesson on its line, and each branch that forks off it. */
export interface Onward<L extends TreeLesson> {
  next?: L;
  branches: { branch: TreeBranch; first: L }[];
}

/**
 * Where to go after lesson `id`. On the trunk, next is the trunk lesson after
 * it, and each branch that forks off it is offered by its first lesson. On a
 * branch, next is the branch's following lesson. Where the line ends, or
 * goes on to a lesson not written yet (`coming`, or turned down by `open`),
 * next is the tree's Next lesson for `save` instead, unless that is this
 * lesson or a branch already offered.
 */
export function onward<L extends TreeLesson>(lessons: readonly L[], branches: readonly TreeBranch[], id: string, save: Progress, open: (l: L) => boolean = () => true): Onward<L> {
  const lesson = lessons.find((l) => l.id === id);
  if (!lesson) return { branches: [] };
  const ok = (l: L | undefined): L | undefined => (l && !l.coming && open(l) ? l : undefined);
  const line = lessons.filter((l) => l.branch === lesson.branch);
  const after = line[line.indexOf(lesson) + 1];
  const forks = lesson.branch ? [] : branches
    .filter((b) => b.from === id)
    .map((branch) => ({ branch, first: ok(lessons.find((l) => l.branch === branch.id)) }))
    .filter((f): f is { branch: TreeBranch; first: L } => f.first !== undefined);
  let next = ok(after);
  if (!next) {
    const tree = ok(nextLesson(lessons, save));
    if (tree && tree.id !== id && !forks.some((f) => f.first.id === tree.id)) next = tree;
  }
  return { next, branches: forks };
}

export interface TreeOptions<L extends TreeLesson> {
  lessons: readonly L[];
  branches: readonly TreeBranch[];
  save: Progress;
  /** The lesson's card, drawn beside its dot. */
  card: (node: TreeNode<L>) => Child;
  /** A localStorage key to remember which pills were left open on this device. */
  remember?: string;
  /**
   * Whether a lesson was started and left part way, to mark its dot. Default:
   * it has a place kept in the save (status.ts), for lessons that have parts.
   */
  started?: (lesson: L) => boolean;
  /** More forks after a trunk lesson, drawn after its branches: a site's bridges (bridges.ts bridgeFork). */
  forks?: (trunk: L) => Child[];
  /** Lessons heard as episodes in the Android app (listening.ts): they count as met for a later lesson's advice. */
  heard?: (id: string) => boolean;
}

const MARK: Partial<Record<TreeState, string>> = { done: '✓' };

function readOpen(key: string | undefined): Set<string> {
  if (!key) return new Set();
  try {
    const v: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
    return new Set(Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
  } catch {
    return new Set();
  }
}

function writeOpen(key: string | undefined, open: Set<string>): void {
  if (!key) return;
  try {
    localStorage.setItem(key, JSON.stringify([...open]));
  } catch {
    // Storage blocked: the pills just start shut next time.
  }
}

/**
 * A branch's colour goes on its fork as --branch. A fork with its own colour
 * is also `tree-tinted`, so kit.css draws its done lessons (dot, card edge and
 * Again) in that colour; one without keeps the trunk's teal.
 */
function forkAttrs(b: TreeBranch, base: string): { className: string; style: string } {
  return b.color ? { className: `${base} tree-tinted`, style: `--branch: ${b.color}` } : { className: base, style: '' };
}

/**
 * The tree: an ordered list of the trunk's lessons, with each branch's pill
 * after the lesson it forks from. The pill holding Next or a lesson left part
 * way starts open, as do any
 * left open before; the rest start shut.
 */
export function treeView<L extends TreeLesson>(o: TreeOptions<L>): HTMLElement {
  const states = treeStates(o.lessons, o.save, o.heard);
  const open = readOpen(o.remember);
  const started = o.started ?? ((l: L) => lessonStatus(o.save, l as StatusLesson) === 'started');
  const nodeEl = (l: L) => {
    const node = states.get(l.id)!;
    const part = node.state !== 'done' && node.state !== 'coming' && started(l) ? ' is-started' : '';
    return el('li.tree-node', { className: `tree-node is-${node.state}${part}`, dataset: { lesson: l.id } },
      el('span.tree-dot', { 'aria-hidden': 'true' }, MARK[node.state] ?? l.code ?? String(l.n)),
      el('div.tree-card', {}, o.card(node)),
    );
  };
  const inBranch = (b: TreeBranch) => o.lessons.filter((l) => l.branch === b.id);

  const pill = (b: TreeBranch) => {
    const lessons = inBranch(b);
    const done = lessons.filter((l) => o.save.lessons[l.id]?.done).length;
    const holdsNext = lessons.some((l) => states.get(l.id)!.state === 'next' || started(l));
    const rail = el('ol.tree-rail', {}, lessons.map(nodeEl));
    rail.hidden = !(holdsNext || open.has(b.id));
    const button = el('button.tree-pill', {
      type: 'button',
      'aria-expanded': String(!rail.hidden),
      onclick: () => {
        rail.hidden = !rail.hidden;
        button.setAttribute('aria-expanded', String(!rail.hidden));
        if (rail.hidden) open.delete(b.id);
        else open.add(b.id);
        writeOpen(o.remember, open);
      },
    },
      el('span.tree-pill-title', {}, branchGlyph(b.kind), b.title),
      el('span.tree-pill-count', {}, `${done}/${lessons.length}`),
      el('span.tree-pill-promise', {}, b.promise),
    );
    return el('li.tree-fork', forkAttrs(b, 'tree-fork'), button, rail);
  };

  const leaf = (b: TreeBranch) => el('li.tree-fork.tree-leaf', forkAttrs(b, 'tree-fork tree-leaf'),
    el('p.tree-leaf-title', {}, branchGlyph(b.kind), b.title),
    el('ol.tree-rail', {}, inBranch(b).map(nodeEl)),
  );

  return el('ol.tree', {}, o.lessons.filter((l) => !l.branch).flatMap((l) => [
    nodeEl(l),
    ...o.branches.filter((b) => b.from === l.id).map((b) => (b.leaf ? leaf(b) : pill(b))),
    ...(o.forks?.(l) ?? []),
  ]));
}

/** Lessons and branches that do not fit together: a branch from nowhere, a need on no lesson, a lesson on no branch. */
export function treeProblems(lessons: readonly TreeLesson[], branches: readonly TreeBranch[]): string[] {
  const ids = new Set(lessons.map((l) => l.id));
  const bids = new Set(branches.map((b) => b.id));
  const out: string[] = [];
  for (const b of branches) {
    if (!lessons.some((l) => l.id === b.from && !l.branch)) out.push(`branch ${b.id} forks from ${b.from}, which is not on the trunk`);
    if (!lessons.some((l) => l.branch === b.id)) out.push(`branch ${b.id} has no lessons`);
  }
  for (const l of lessons) {
    if (l.branch && !bids.has(l.branch)) out.push(`${l.id} is on branch ${l.branch}, which does not exist`);
    for (const id of [...(l.needs ?? []), ...(l.betterAfter ?? [])]) if (!ids.has(id)) out.push(`${l.id} leans on ${id}, which is not a lesson`);
  }
  return out;
}
