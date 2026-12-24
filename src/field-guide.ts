// The field guide: a page of its own in every course that fills in as the
// reader goes. Each lesson marked done (finished, or marked done on the home
// page) adds its summary points, under its name, grouped as the home page's
// tree is: the trunk first, then each branch the reader has started. A
// lesson can also put a figure in the guide: a still or a live figure whose
// block in the lesson's JSON says "guide": true, such as a photo of a
// mineral or a chart worth keeping beside the points. Nothing is put in by
// default; the author picks the few that are worth it.
//
// A course that draws plates (`plates`) turns the guide into an illustrated
// book: each done lesson with a `plate` in its JSON shows as a numbered plate,
// a drawing in the course's own style with the few lines worth keeping for
// good under it, and a contents of every plate at the top, the ones still to
// earn left as empty frames. A plate is drawn in code (SVG), never an image
// file, so the guide stays light. A lesson with no plate keeps its summary.
//
// The summaries are read from the lessons as the course passes them in,
// with any edits loaded in Settings, so a change to a summary shows here and
// in the lesson alike. The page prints on white paper (kit.css "Field
// guide"), one lesson never split across two pages, without the menu, the
// buttons or the lessons still to come.

import { el, type Child } from './dom';
import type { FigureContext, FigureFactory } from './figure';
import type { FootnoteSet } from './footnote';
import { isDiagram, type DiagramBlock } from './blocks';
import type { GuidePlate, Lesson } from './lesson';
import type { Progress } from './progress';
import type { View } from './router';
import type { Store } from './store';
import { nextLesson, type TreeBranch } from './tree';

/** A lesson as the guide reads it: the player's lesson, on a branch or the trunk. */
export type GuideLesson = Lesson & { branch?: string };

/** A plate's drawing: its options in, an SVG (or any node) out. Drawn twice, large and as a thumbnail. */
export type PlateDrawing = (options: Record<string, unknown>) => Element;

/** The lessons with plates, in the course's order, each with its plate's number from 1. */
export function plateNumbers(lessons: readonly Lesson[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const l of lessons) if (!l.coming && l.parts.length > 0 && l.plate) out.set(l.id, out.size + 1);
  return out;
}

/** A run of lessons in the guide: the trunk, or one branch. */
export interface GuideGroup<L extends GuideLesson> {
  /** Left out for the trunk. */
  branch?: TreeBranch;
  /** Its lessons the reader has done, in the course's order. */
  done: L[];
  /** Its written lessons still to do. */
  waiting: L[];
}

/** Whether a lesson's summary is in the guide: it is written and marked done (a skipped lesson is not). */
export const inGuide = (save: Pick<Progress, 'lessons'>, l: Lesson): boolean =>
  !l.coming && l.parts.length > 0 && save.lessons[l.id]?.done === true;

/** The blocks of a lesson that go into the guide: diagrams marked "guide": true, in reading order. */
export function guideFigures<F extends string>(lesson: Lesson<F>): DiagramBlock<F>[] {
  return lesson.parts.flatMap((p) => p.blocks.filter((b): b is DiagramBlock<F> => isDiagram(b) && b.type !== 'quiz' && b.guide === true));
}

/**
 * The lessons in guide order: the trunk, then each branch in the order the
 * trunk reaches its fork (in the order given, for forks at one lesson). A
 * branch with nothing done is left out; so is a lesson not yet written.
 */
export function guideGroups<L extends GuideLesson>(lessons: readonly L[], branches: readonly TreeBranch[], save: Pick<Progress, 'lessons'>): GuideGroup<L>[] {
  const written = lessons.filter((l) => !l.coming && l.parts.length > 0);
  const known = new Set(branches.map((b) => b.id));
  const split = (ls: L[]): Omit<GuideGroup<L>, 'branch'> => ({ done: ls.filter((l) => inGuide(save, l)), waiting: ls.filter((l) => !inGuide(save, l)) });
  const trunk = written.filter((l) => !l.branch || !known.has(l.branch));
  const at = (b: TreeBranch) => {
    const i = lessons.findIndex((l) => l.id === b.from);
    return i < 0 ? lessons.length : i;
  };
  const order = branches.map((b, i) => ({ b, i })).sort((x, y) => at(x.b) - at(y.b) || x.i - y.i).map((x) => x.b);
  const out: GuideGroup<L>[] = [{ ...split(trunk) }];
  for (const b of order) {
    const g = split(written.filter((l) => l.branch === b.id));
    if (g.done.length) out.push({ branch: b, ...g });
  }
  return out;
}

export interface FieldGuideOptions<L extends GuideLesson, S extends Progress> {
  /** The course's name, over the heading and on the printed page. */
  title: string;
  lessons: readonly L[];
  /** The home page's branches (tree.ts); without them every lesson is the trunk's. */
  branches?: readonly TreeBranch[];
  store: Store<S>;
  /** A summary point's markup to a node, as the lesson player's `prose`. */
  prose: (text: string, notes?: FootnoteSet) => HTMLElement;
  /** The course's figures, for the blocks marked "guide": true. */
  figures: Readonly<Record<string, FigureFactory>>;
  /** Where a lesson opens. Default /lesson. */
  lessonPath?: string;
  /** What a lesson is called. Default "Lesson". */
  noun?: string;
  /** Words under the heading in place of the default ones. */
  intro?: Child;
  /**
   * The course's plate drawings by id, for lessons with a `plate`. Given, the
   * guide shows those lessons as plates; left out, every lesson shows its summary.
   */
  plates?: Readonly<Record<string, PlateDrawing>>;
  /** Draw the page's own heading. Default true; false for a guide shown inside a page of the course's own, under its heading. */
  heading?: boolean;
}

const plural = (n: number, word: string) => `${n} ${word.toLowerCase()}${n === 1 ? '' : 's'}`;

/**
 * The guide's contents, for a page of the course's own (Clouds shows it as a
 * tab of its field guide). `close` stops its figures; call it when the page goes.
 */
export function fieldGuideBody<L extends GuideLesson, S extends Progress>(o: FieldGuideOptions<L, S>): { node: HTMLElement; close: () => void } {
  const closed = new AbortController();
  const save = o.store.get();
  const path = o.lessonPath ?? '/lesson';
  const noun = o.noun ?? 'Lesson';
  const groups = guideGroups(o.lessons, o.branches ?? [], save);
  const done = groups.reduce((n, g) => n + g.done.length, 0);
  const total = o.lessons.filter((l) => !l.coming && l.parts.length > 0).length;
  const ctx: FigureContext = { save, closed: closed.signal, score: () => {} };

  const figureOf = (b: DiagramBlock): HTMLElement => {
    const factory = o.figures[b.id];
    const caption = el('figcaption.fg-caption', {}, o.prose(b.caption));
    if (!factory) return el('figure.fg-fig', { 'data-figure': b.id }, caption);
    const handle = factory(ctx, b.goal, b.options);
    // Every picture loads now, so a page printed before it is scrolled has them all.
    for (const img of handle.node.querySelectorAll('img')) img.loading = 'eager';
    return el('figure.fg-fig', { 'data-figure': b.id }, handle.node, caption);
  };

  const numbers = o.plates ? plateNumbers(o.lessons) : new Map<string, number>();
  const drawn = (p: GuidePlate): Element | null => {
    const draw = o.plates?.[p.draw];
    if (!draw) return null;
    try {
      return draw(p.options ?? {});
    } catch (e) {
      console.error(`plate ${p.draw}`, e);
      return null;
    }
  };

  const plain = (l: L) =>
    el('article.fg-lesson', { id: `fg-${l.id}` },
      el('header.fg-head', {},
        el('p.fg-code', {}, `${noun} ${l.code ?? l.n}`),
        el('h3', {}, el('a', { href: `#${path}/${l.id}` }, l.title))),
      l.summary.length
        ? el('ul.fg-points', {}, l.summary.map((point) => el('li', {}, o.prose(point))))
        : el('p.fg-none', {}, 'This lesson has no summary yet.'),
      figs(l));

  const plated = (l: L, p: GuidePlate) =>
    el('article.fg-lesson.fg-plate', { id: `fg-${l.id}` },
      el('header.fg-head', {},
        el('p.fg-code', {}, `Plate ${numbers.get(l.id)}`),
        el('h3', {}, p.title)),
      el('figure.fg-plate-art', {}, drawn(p)),
      el('ul.fg-keep', {}, p.keep.map((line) => el('li', {}, o.prose(line)))),
      el('p.fg-from', {},
        p.story ? el('span.fg-story', {}, o.prose(p.story)) : null,
        el('a', { href: `#${path}/${l.id}` }, `${noun} ${l.code ?? l.n}: ${l.title}`)),
      figs(l));

  const entry = (l: L) => (o.plates && l.plate ? plated(l, l.plate) : plain(l));

  const contents = () => {
    const all = o.lessons.filter((l) => numbers.has(l.id));
    if (!all.length) return null;
    const got = all.filter((l) => inGuide(save, l)).length;
    return el('nav.fg-contents', { 'aria-label': 'Plates' },
      el('p.fg-contents-title', {}, `Plates: ${got} of ${all.length}`),
      el('ol', {}, all.map((l) => {
        const n = numbers.get(l.id)!;
        if (!inGuide(save, l)) return el('li.fg-thumb.fg-locked', { title: `Plate ${n}: finish ${noun.toLowerCase()} ${l.code ?? l.n}` }, el('span.fg-thumb-art', { 'aria-hidden': 'true' }), el('span.fg-thumb-n', {}, String(n)));
        return el('li.fg-thumb', {},
          el('button', { type: 'button', title: l.plate!.title, onclick: () => document.getElementById(`fg-${l.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }) },
            el('span.fg-thumb-art', { 'aria-hidden': 'true' }, drawn(l.plate!)),
            el('span.fg-thumb-n', {}, String(n)),
            el('span.fg-thumb-name', {}, l.plate!.title)));
      })));
  };

  const figs = (l: L) => {
    const blocks = guideFigures(l);
    return blocks.length ? el('div.fg-figs', {}, blocks.map(figureOf)) : null;
  };

  const sections = groups.map((g) => {
    if (!g.done.length && g.branch) return null;
    const color = g.branch?.color;
    const left = g.waiting.length
      ? el('p.fg-waiting', {}, `${plural(g.waiting.length, noun)} ${g.branch ? 'on this branch' : 'on the trunk'} still to come.`)
      : null;
    return el('section.fg-group', { className: g.branch ? 'fg-group fg-branch' : 'fg-group', style: color ? `--fg-branch: ${color}` : undefined },
      (o.branches?.length ?? 0) > 0
        ? el('h2.fg-group-title', {}, g.branch ? g.branch.title : 'The trunk', g.branch?.promise ? el('span', {}, g.branch.promise) : null)
        : null,
      g.done.map(entry),
      left);
  });

  const next = nextLesson(o.lessons, save);
  const empty = done === 0
    ? el('div.fg-empty', {},
        el('p', {}, `Nothing here yet. Each ${noun.toLowerCase()} you finish adds its ${o.plates ? 'plate' : 'summary'} to this guide, so it grows into a reference for the whole course. A ${noun.toLowerCase()} you mark done on the home page counts too.`),
        next ? el('a.btn', { href: `#${path}/${next.id}` }, `Start ${noun.toLowerCase()} ${next.code ?? next.n}: ${next.title}`) : null)
    : null;

  const printed = new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
  const node = el(o.plates ? 'div.field-guide.fg-book' : 'div.field-guide', {},
    o.heading === false ? null : el('header.fg-top', {}, el('p.fg-course', {}, o.title), el('h1', {}, 'Field guide')),
    el('div.fg-intro', {},
      o.intro ?? el('p', {}, done
        ? `${done} of ${total} ${noun.toLowerCase()}s done. Each one you finish adds its ${o.plates ? 'plate' : 'summary'} here.`
        : `0 of ${total} ${noun.toLowerCase()}s so far.`),
      done ? el('div.fg-actions', {}, el('button.btn', { type: 'button', onclick: () => window.print() }, 'Print or save as PDF')) : null),
    empty,
    done && o.plates ? contents() : null,
    done ? sections : null,
    el('p.fg-print-foot', {}, `${o.title}: field guide, ${done} of ${total} ${noun.toLowerCase()}s, ${printed}.`));
  return { node, close: () => closed.abort() };
}

/** The field guide as a page, at /field-guide in defineCourse. */
export function fieldGuideView<L extends GuideLesson, S extends Progress>(o: FieldGuideOptions<L, S>): View {
  return (root) => {
    const { node, close } = fieldGuideBody(o);
    root.append(el('div.page.fg-page', {}, node));
    return close;
  };
}
