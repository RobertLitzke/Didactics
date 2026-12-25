// Bridges: short courses that join two courses on a site, shown inside each
// of the two courses' lesson trees. A bridge forks off the trunk after the
// lesson where this course has covered what it leans on, like a branch, and
// says how ready the reader is on both sides: the lessons it leans on here,
// and the ones in the other course, read from that course's save. Nothing is
// locked; the hint only says how approachable the bridge is.
//
// The bridges are the site's (one list, usually the catalog's map), served
// with the encyclopedia's data (vite `encyclopedia.bridges`). A bridge with
// no `folder` is in preparation: its planned lessons show as Coming. Once its
// own course is written, its lessons open in that course's folder.

import { el, type Child } from './dom';
import { branchGlyph } from './tree';

/** Where a bridge sits in one of its two courses. */
export interface BridgePlace {
  /** The trunk lesson it forks after: the point where this course has covered what the bridge leans on. */
  after: string;
  /** The lessons in this course it leans on. Default: just `after`. */
  needs?: readonly string[];
}

/** One planned or written lesson of a bridge. */
export interface BridgeLesson {
  id: string;
  title: string;
  /** One line on what it teaches. */
  teaches?: string;
}

/** A short course that joins two courses. */
export interface SiteBridge {
  id: string;
  title: string;
  /** Its name on the course map (course-map.ts), one or two words. Default: the title without a leading "The". */
  short?: string;
  /** The two courses it joins, by folder. */
  between: readonly [string, string] | readonly string[];
  /** A sentence on what it covers. */
  promise: string;
  /** Its own course's folder, once written; until then it is in preparation. */
  folder?: string;
  /** Where it forks in each of its two courses, by folder. A bridge with no place in a course is not drawn there. */
  in?: Readonly<Record<string, BridgePlace>>;
  /** Its lessons in order: planned ones while it has no folder. */
  lessons?: readonly BridgeLesson[];
}

/** What a bridge needs to know of each course on the site (a slice of the encyclopedia's courses). */
export interface BridgeCourse {
  title: string;
  /** Its save's localStorage key (course.json "save"). Default "<folder>.save". */
  save?: string;
  /** Where its lessons are, if not /lesson. */
  lessonPath?: string;
  /** Its icon, relative to its folder (course.json "icon" without "public/"). */
  icon?: string;
  /** Its written lessons' titles, by id. */
  lessons: Record<string, string>;
}

export interface BridgeSite {
  bridges?: readonly SiteBridge[];
  courses: Record<string, BridgeCourse>;
}

/** The lessons a reader has passed (done or set aside), by id, as a save holds them. */
export type PassedLessons = (id: string) => boolean;

/** One side of a bridge, as ready as the reader is. */
export interface BridgeSide {
  course: string;
  title: string;
  /** The lessons there it leans on, with the ones not yet passed. */
  needs: { id: string; title: string }[];
  missing: { id: string; title: string }[];
}

/** A bridge as one course shows it: where it forks, and how ready the reader is here and there. */
export interface BridgeHere {
  bridge: SiteBridge;
  after: string;
  here: BridgeSide;
  there: BridgeSide;
  /** The bridge's lessons, each with whether it is written and done. */
  lessons: { lesson: BridgeLesson; href?: string; done: boolean }[];
}

/** Reads another course's save from localStorage: which lessons it has passed. Nothing passed when it is missing, blocked or not JSON. */
export function savedPassed(key: string, storage: Pick<Storage, 'getItem'> | undefined = globalThis.localStorage): PassedLessons {
  let lessons: Record<string, { done?: boolean; skipped?: boolean } | undefined> = {};
  try {
    const raw: unknown = JSON.parse(storage?.getItem(key) ?? 'null');
    const l = raw && typeof raw === 'object' ? (raw as { lessons?: unknown }).lessons : undefined;
    if (l && typeof l === 'object') lessons = l as typeof lessons;
  } catch {
    // Storage blocked or a broken save: nothing counts as passed.
  }
  return (id) => Boolean(lessons[id]?.done || lessons[id]?.skipped);
}

/** A course's title before any colon: "Photography" for "Photography: Out of Auto". */
const shortTitle = (t: string) => t.split(':')[0].trim();

const saveKey = (site: BridgeSite, folder: string) => site.courses[folder]?.save ?? `${folder}.save`;

/** A lesson's address from another course's folder. */
export function lessonHref(site: BridgeSite, folder: string, id: string): string {
  return `../${folder}/#${site.courses[folder]?.lessonPath ?? '/lesson'}/${id}`;
}

/**
 * The bridges course `course` shows, each with where it forks and how ready
 * the reader is on both sides. `passedHere` reads this course's own save;
 * `passedIn` another course's (default: its save in localStorage).
 */
export function bridgesHere(site: BridgeSite, course: string, passedHere: PassedLessons, passedIn: (folder: string) => PassedLessons = (f) => savedPassed(saveKey(site, f))): BridgeHere[] {
  const out: BridgeHere[] = [];
  for (const bridge of site.bridges ?? []) {
    const place = bridge.in?.[course];
    const other = bridge.between.find((f) => f !== course);
    if (!place || !other || !bridge.between.includes(course)) continue;
    const side = (folder: string, p: BridgePlace | undefined, passed: PassedLessons): BridgeSide => {
      const c = site.courses[folder];
      const needs = (p ? p.needs ?? [p.after] : []).map((id) => ({ id, title: c?.lessons[id] ?? id }));
      return { course: folder, title: shortTitle(c?.title ?? folder), needs, missing: needs.filter((l) => !passed(l.id)) };
    };
    const own = bridge.folder;
    const ownPassed = own ? passedIn(own) : () => false;
    out.push({
      bridge,
      after: place.after,
      here: side(course, place, passedHere),
      there: side(other, bridge.in?.[other], passedIn(other)),
      lessons: (bridge.lessons ?? []).map((lesson) => {
        const written = Boolean(own && site.courses[own]?.lessons[lesson.id]);
        return { lesson, href: written ? lessonHref(site, own!, lesson.id) : undefined, done: written && ownPassed(lesson.id) };
      }),
    });
  }
  return out;
}

/** "Ready" or how far off, for one side: the mark (✓ ◐ ○) and the words. */
export function sideHint(side: BridgeSide): { mark: '✓' | '◐' | '○'; ready: boolean; text: string } {
  if (!side.missing.length) return { mark: '✓', ready: true, text: `${side.title}: ready` };
  const some = side.missing.length < side.needs.length;
  return { mark: some ? '◐' : '○', ready: false, text: `${side.title}: better after ${side.missing.map((l) => l.title).join(' and ')}` };
}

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
    // Storage blocked: the pill just starts shut next time.
  }
}

/**
 * A bridge's fork in the tree: a pill like a branch's (the bridge glyph, its
 * title, "with <other course>" and its promise), and under it, always shown,
 * how ready the reader is here and in the other course, with links to the
 * lessons there it leans on. The pill opens a rail of the bridge's lessons.
 * `remember` is a localStorage key for which bridge pills were left open.
 */
export function bridgeFork(b: BridgeHere, site: BridgeSite, remember?: string): HTMLElement {
  const open = readOpen(remember);
  const written = b.lessons.filter((l) => l.href);
  const done = b.lessons.filter((l) => l.done).length;
  const rail = el('ol.tree-rail', {}, b.lessons.map((l, i) => el('li.tree-node', { className: `tree-node is-${l.done ? 'done' : l.href ? 'open' : 'coming'}`, dataset: { bridgeLesson: l.lesson.id } },
    el('span.tree-dot', { 'aria-hidden': 'true' }, l.done ? '✓' : `B${i + 1}`),
    el('div.tree-card', {}, el('div.lesson-card', { className: `lesson-card stand-${l.done ? 'done' : 'new'}` },
      el('div', {}, el('h3', {}, l.lesson.title), l.lesson.teaches ? el('p', {}, l.lesson.teaches) : null, l.href ? null : el('p.score', {}, 'Coming')),
      l.href ? el('div.lesson-actions', {}, el('a.btn', { href: l.href }, l.done ? 'Again' : 'Open')) : null)),
  )));
  rail.hidden = !open.has(b.bridge.id);
  const button = el('button.tree-pill', {
    type: 'button',
    'aria-expanded': String(!rail.hidden),
    onclick: () => {
      rail.hidden = !rail.hidden;
      button.setAttribute('aria-expanded', String(!rail.hidden));
      if (rail.hidden) open.delete(b.bridge.id);
      else open.add(b.bridge.id);
      writeOpen(remember, open);
    },
  },
    el('span.tree-pill-title', {}, branchGlyph('bridge'), b.bridge.title),
    el('span.tree-pill-count', {}, written.length ? `${done}/${b.lessons.length}` : 'Soon'),
    el('span.tree-pill-promise', {}, `A bridge with ${b.there.title}. ${b.bridge.promise}`),
  );
  const line = (side: BridgeSide, links: boolean): Child => {
    const h = sideHint(side);
    const words: Child[] = h.ready || !links
      ? [h.text]
      : [`${side.title}: better after `, ...side.missing.flatMap((l, i) => [i ? ' and ' : '', el('a', { href: lessonHref(site, side.course, l.id) }, l.title)])];
    return el('li', { className: h.ready ? 'is-ready' : 'is-not-ready' }, el('span.bridge-mark', { 'aria-hidden': 'true', dataset: { mark: h.mark === '✓' ? 'all' : h.mark === '◐' ? 'some' : 'none' } }), el('span', {}, ...words));
  };
  const ready = el('ul.bridge-ready', { 'aria-label': 'How ready you are for this bridge' }, line(b.here, false), line(b.there, true));
  return el('li.tree-fork.tree-bridge', { className: `tree-fork tree-bridge tree-tinted${written.length ? '' : ' is-coming'}`, style: '--branch: var(--b-bridge)', dataset: { bridge: b.bridge.id } }, button, ready, rail);
}

/**
 * Every bridge fork a course draws, by the trunk lesson it goes after: for a
 * home page of the course's own (courseHome and treeView's `forks` use it
 * too). `trunk` is the trunk's lessons in order; a bridge whose `after` is
 * not among them goes after the last. `passed` reads this course's save.
 */
export function bridgeForks(o: { site: BridgeSite; course: string; trunk: readonly { id: string }[]; passed: PassedLessons; remember?: string; passedIn?: (folder: string) => PassedLessons }): (id: string) => HTMLElement[] {
  const here = bridgesHere(o.site, o.course, o.passed, o.passedIn);
  const last = o.trunk.at(-1)?.id;
  const at = (b: BridgeHere) => (o.trunk.some((l) => l.id === b.after) ? b.after : last);
  return (id) => here.filter((b) => at(b) === id).map((b) => bridgeFork(b, o.site, o.remember));
}

/**
 * Problems with the site's bridges for a content test: a place in a course it
 * does not join, a lesson that course does not have, a bridge with no places,
 * or a lesson id used twice. Trunk lessons are the course's own business:
 * a fork after a lesson not on the trunk is drawn at the trunk's end.
 */
export function bridgeProblems(site: BridgeSite): string[] {
  const out: string[] = [];
  const ids = new Set<string>();
  for (const b of site.bridges ?? []) {
    const name = `bridge ${b.id}`;
    if (ids.has(b.id)) out.push(`${name}: two bridges have this id`);
    ids.add(b.id);
    const places = Object.entries(b.in ?? {});
    for (const [folder, p] of places) {
      if (!b.between.includes(folder)) { out.push(`${name}: placed in ${folder}, which it does not join`); continue; }
      const c = site.courses[folder];
      if (!c) { out.push(`${name}: no course ${folder}`); continue; }
      for (const id of [p.after, ...(p.needs ?? [])]) if (!c.lessons[id]) out.push(`${name}: ${folder} has no lesson ${id}`);
    }
    const lessonIds = (b.lessons ?? []).map((l) => l.id);
    if (new Set(lessonIds).size !== lessonIds.length) out.push(`${name}: two lessons share an id`);
    if (places.length && !lessonIds.length) out.push(`${name}: placed in a course but has no lessons`);
  }
  return out;
}
