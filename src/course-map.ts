// The course map: the whole lesson tree in one small drawing, opened from a
// button in the top bar of a course's home page. The trunk runs down as a
// line of numbered stations; each branch leaves it to the right as a line of
// small boxes with its short name, and each bridge leaves to the left (dashed
// while it is still being written),
// ending in its course's icon. A box carries no title: a check for a lesson
// done, a speaker for one heard in the Android app (never on the web), a ring
// for Next. Tapping a box closes the map and scrolls the home page to that
// lesson's card, opening its branch or bridge pill first.
//
// courseMapData reads the tree's states into lines, courseMapLayout places
// them (pure numbers, for tests), courseMapSvg draws them and courseMap is the
// button and drawer. courseHome uses all of it; a home page of a course's own
// that draws a treeView can call courseMapButton with the same lessons.

import { el, svg } from './dom';
import type { Progress } from './progress';
import { treeStates, type TreeBranch, type TreeLesson } from './tree';
import type { BridgeHere, BridgeSite } from './bridges';

/** How a box on the map is drawn. */
export type MapState = 'done' | 'heard' | 'next' | 'open' | 'coming';

export interface MapLesson {
  id: string;
  /** Its name on the trunk ("7") or branch ("P2"), for the station and screen readers. */
  code: string;
  title: string;
  state: MapState;
}

/** A branch or a bridge: a line of boxes leaving one trunk lesson. */
export interface MapLine {
  id: string;
  /** One or two words beside the line. */
  label: string;
  /** A CSS colour, such as var(--b-fir). */
  color: string;
  /** The trunk lesson it leaves from. */
  from: string;
  lessons: MapLesson[];
  /** A bridge to another course: drawn to the left, with `icon` at its end; dashed until one of its lessons is written. */
  bridge?: boolean;
  icon?: string;
}

export interface CourseMapData {
  trunk: MapLesson[];
  lines: MapLine[];
}

/** A branch's or bridge's name on the map: its `short`, else its title without a leading "The". */
export const shortLabel = (o: { title: string; short?: string }): string => o.short ?? o.title.replace(/^The\s+/, '').replace(/^./, (c) => c.toUpperCase());

/**
 * The map's lines from the tree: each lesson's state (treeStates), lessons
 * `heard` in the Android app, and the site's bridges here (bridgesHere).
 * A bridge's `after` lesson off the trunk puts it at the trunk's end, as
 * bridgeForks does.
 */
export function courseMapData<L extends TreeLesson & { title: string }>(o: {
  lessons: readonly L[];
  branches: readonly TreeBranch[];
  save: Progress;
  heard?: (id: string) => boolean;
  bridges?: readonly BridgeHere[];
  site?: BridgeSite;
}): CourseMapData {
  const heard = o.heard ?? (() => false);
  const states = treeStates(o.lessons, o.save, heard);
  const item = (l: L): MapLesson => {
    const s = states.get(l.id)!.state;
    const state: MapState = s === 'done' || s === 'skipped' ? 'done' : s === 'coming' ? 'coming' : s === 'next' ? 'next' : heard(l.id) ? 'heard' : 'open';
    return { id: l.id, code: l.code ?? String(l.n), title: l.title, state };
  };
  const trunk = o.lessons.filter((l) => !l.branch);
  const lines: MapLine[] = o.branches.map((b) => ({
    id: b.id,
    label: shortLabel(b),
    color: b.color ?? 'var(--teal)',
    from: b.from,
    lessons: o.lessons.filter((l) => l.branch === b.id).map(item),
  }));
  const last = trunk.at(-1)?.id ?? '';
  for (const b of o.bridges ?? []) {
    const folder = b.bridge.folder;
    const icon = folder && o.site?.courses[folder]?.icon;
    lines.push({
      id: b.bridge.id,
      label: shortLabel(b.bridge),
      color: 'var(--b-bridge)',
      from: trunk.some((l) => l.id === b.after) ? b.after : last,
      bridge: true,
      icon: icon ? `../${folder}/${icon}` : undefined,
      lessons: b.lessons.map((l, i) => ({ id: l.lesson.id, code: `B${i + 1}`, title: l.lesson.title, state: l.done ? 'done' : l.href ? 'open' : 'coming' })),
    });
  }
  return { trunk: trunk.map(item), lines: lines.filter((l) => l.lessons.length && trunk.some((t) => t.id === l.from)) };
}

/** Sizes, in pixels. */
const STEP = 30.5; // rows, one below the next
const STATION = 24;
const BOX = 15;
const PITCH = 18.5; // boxes along a line, at most
const MIN_PITCH = 11; // and at least, before a line wraps
const TOP = 16;
const LABEL = 6.4; // a character of a label, roughly, at 11.5px
const MIN_LABEL = 48; // room kept for a label before a line wraps
const BRIDGE_MAX = 5; // boxes in a row on the bridge side

export interface PlacedLine {
  line: MapLine;
  /** The row of the trunk lesson it leaves from, and the row its first boxes sit on. */
  fromRow: number;
  row: number;
  /** The centre of its first box, the step between boxes, a box's size and how many go in a row. */
  x: number;
  pitch: number;
  box: number;
  perRow: number;
  /** Rows its boxes take. */
  rows: number;
  /** The label, cut to fit, and where it goes. */
  label: string;
  labelX: number;
  labelY: number;
}

export interface CourseMapLayout {
  width: number;
  height: number;
  /** The trunk's x. */
  trunkX: number;
  /** Each trunk lesson's row, in order. */
  trunkRows: number[];
  /** The centre y of a row. */
  y: (row: number) => number;
  lines: PlacedLine[];
}

const fit = (text: string, room: number): string => {
  const n = Math.floor(room / LABEL);
  if (text.length <= n) return text;
  return n < 4 ? '' : `${text.slice(0, n - 1).trimEnd()}…`;
};

/**
 * Where everything goes in a drawing `width` wide. Each trunk lesson takes a
 * row, and as many more as the lines leaving it need, so the trunk opens out
 * where it branches: a branch's first line is level with its lesson, a second
 * branch from the same lesson sits a row below, reached by a 45° bend.
 * Branches go right, bridges left. A long line closes up its boxes to fit,
 * and wraps onto another row only when they would get too small.
 */
export function courseMapLayout(data: CourseMapData, width: number): CourseMapLayout {
  const bridges = data.lines.filter((l) => l.bridge);
  const bridgeBoxes = Math.min(BRIDGE_MAX, Math.max(0, ...bridges.map((b) => b.lessons.length)));
  const left = bridges.length ? 14 + 24 + bridgeBoxes * PITCH + 10 : 8;
  const trunkX = left + STATION / 2;
  const y = (row: number) => TOP + STATION / 2 + row * STEP;
  const placed: PlacedLine[] = [];
  const trunkRows: number[] = [];

  const right = (line: MapLine, fromRow: number, row: number): PlacedLine => {
    const bend = (row - fromRow) * STEP;
    const edge = trunkX + STATION / 2 + 10 + bend;
    const room = width - 4 - edge;
    const n = line.lessons.length;
    const want = Math.min(line.label.length * LABEL, Math.max(MIN_LABEL, room * 0.45)) + 4;
    let pitch = Math.max(MIN_PITCH, Math.min(PITCH, (room - want) / n));
    let perRow = n;
    if (n * pitch + MIN_LABEL > room) {
      pitch = MIN_PITCH;
      perRow = Math.max(1, Math.floor((room - MIN_LABEL) / pitch));
    }
    const box = Math.min(BOX, pitch - 3.5);
    const end = edge + Math.min(perRow, n) * pitch + 4;
    return { line, fromRow, row, x: edge + box / 2, pitch, box, perRow, rows: Math.ceil(n / perRow), label: fit(line.label, width - end), labelX: end, labelY: y(row) + 4 };
  };
  const leftward = (line: MapLine, fromRow: number, row: number): PlacedLine => {
    const perRow = Math.min(BRIDGE_MAX, line.lessons.length);
    return {
      line, fromRow, row, x: trunkX - STATION / 2 - 10 - BOX / 2, pitch: PITCH, box: BOX, perRow, rows: Math.ceil(line.lessons.length / perRow),
      label: fit(line.label, trunkX - STATION / 2 - 6), labelX: trunkX - STATION / 2 - 8, labelY: y(row) - 12,
    };
  };

  let row = 0;
  for (const t of data.trunk) {
    trunkRows.push(row);
    let r = row;
    for (const line of data.lines.filter((l) => !l.bridge && l.from === t.id)) {
      const p = right(line, row, r);
      placed.push(p);
      r += p.rows;
    }
    let l = row;
    for (const line of data.lines.filter((x) => x.bridge && x.from === t.id)) {
      const p = leftward(line, row, l);
      placed.push(p);
      l += p.rows;
    }
    row = Math.max(row + 1, r, l);
  }
  return { width, height: y(row - 1) + STATION / 2 + 8, trunkX, trunkRows, y, lines: placed };
}

const NAMED: Record<MapState, string> = { done: 'done', heard: 'listened', next: 'next', open: '', coming: 'coming' };

function text(attrs: Record<string, string | number>, words: string): SVGElement {
  const t = svg('text', attrs);
  t.textContent = words;
  return t;
}

/** A check mark centred on (cx, cy), `s` across. */
const check = (cx: number, cy: number, s: number) => svg('path', {
  class: 'cmap-check',
  d: `M${cx - 0.35 * s},${cy + 0.02 * s} L${cx - 0.1 * s},${cy + 0.27 * s} L${cx + 0.37 * s},${cy - 0.28 * s}`,
  'stroke-width': 0.17 * s,
});

/** A small speaker with two sound waves, centred on (cx, cy), `s` across. */
const speaker = (cx: number, cy: number, s: number) => {
  const k = s / 12;
  return svg('g', { class: 'cmap-speaker' },
    svg('path', { class: 'cmap-speaker-body', d: `M${cx - 4.6 * k},${cy - 1.6 * k}h${2 * k}l${2.6 * k},${-2.4 * k}v${8 * k}l${-2.6 * k},${-2.4 * k}h${-2 * k}z` }),
    svg('path', { class: 'cmap-wave', d: `M${cx + 1.6 * k},${cy - 2 * k}q${1.6 * k},${2 * k} 0,${4 * k}`, 'stroke-width': 1.3 * k }),
    svg('path', { class: 'cmap-wave', d: `M${cx + 3.4 * k},${cy - 3.8 * k}q${3 * k},${3.8 * k} 0,${7.6 * k}`, 'stroke-width': 1.3 * k }));
};

/** One lesson's box, a button: `go` says where a tap leads. */
function box(l: MapLesson, cx: number, cy: number, size: number, go: string, hit: { w: number; h: number }, label: string | null, name: string): SVGElement {
  const g = svg('g', {
    class: `cmap-box is-${l.state}`,
    'data-go': go,
    ...(l.state === 'coming' ? { 'aria-disabled': 'true' } : { role: 'button', tabindex: 0 }),
    'aria-label': [name, l.title, NAMED[l.state]].filter(Boolean).join(', '),
  });
  if (l.state === 'next') g.append(svg('rect', { class: 'cmap-ring', x: cx - size / 2 - 4, y: cy - size / 2 - 4, width: size + 8, height: size + 8, rx: size * 0.26 + 4 }));
  g.append(svg('rect', { class: 'cmap-hit', x: cx - hit.w / 2, y: cy - hit.h / 2, width: hit.w, height: hit.h }));
  g.append(svg('rect', { class: 'cmap-face', x: cx - size / 2, y: cy - size / 2, width: size, height: size, rx: size * 0.26 }));
  if (l.state === 'done') g.append(check(cx, cy, size * 0.62));
  else if (l.state === 'heard') g.append(speaker(cx, cy, size * 0.6));
  else if (label) g.append(text({ class: 'cmap-num', x: cx, y: cy + size * 0.17, 'font-size': size * 0.46 }, label));
  return g;
}

/** The map as an SVG `width` wide. Its boxes carry `data-go`: "lesson:<id>" or "bridge:<bridge>:<lesson>". */
export function courseMapSvg(data: CourseMapData, width: number, noun = 'Lesson'): SVGElement {
  const lay = courseMapLayout(data, width);
  const { trunkX } = lay;
  const y = (row: number) => lay.y(row);
  const ty = (i: number) => lay.y(lay.trunkRows[i]);
  const root = svg('svg', { class: 'cmap-svg', width, height: lay.height, viewBox: `0 0 ${width} ${lay.height}`, role: 'group', 'aria-label': 'Course map' });

  // The trunk: solid as far as the lessons are done, fainter after.
  const lastDone = data.trunk.reduce((n, l, i) => (l.state === 'done' ? i : n), -1);
  const n = data.trunk.length;
  if (n > 1) {
    if (lastDone > 0) root.append(svg('line', { class: 'cmap-trunk is-done', x1: trunkX, y1: ty(0), x2: trunkX, y2: ty(lastDone) }));
    root.append(svg('line', { class: 'cmap-trunk', x1: trunkX, y1: ty(Math.max(0, lastDone)), x2: trunkX, y2: ty(n - 1) }));
  }

  for (const p of lay.lines) {
    const { line } = p;
    const unwritten = line.bridge && line.lessons.every((l) => l.state === 'coming');
    const g = svg('g', { class: line.bridge ? `cmap-line is-bridge${unwritten ? ' is-unwritten' : ''}` : 'cmap-line', style: `--line-c: ${line.color}`, 'data-line': line.id });
    const py = y(p.fromRow);
    const rowsY = Array.from({ length: p.rows }, (_, r) => y(p.row + r));
    const at = (i: number) => {
      const r = Math.floor(i / p.perRow);
      const c = i % p.perRow;
      return { cx: line.bridge ? p.x - c * p.pitch : p.x + c * p.pitch, cy: rowsY[r] };
    };
    const lastX = at(Math.min(p.perRow, line.lessons.length) - 1).cx;
    if (line.bridge) {
      const tip = lastX - p.box / 2 - 8;
      const ends = rowsY.map((ry) => `M${trunkX},${ry}H${tip}`).join('');
      g.append(svg('path', { class: 'cmap-rail', d: p.row === p.fromRow ? ends : `M${trunkX},${py}V${rowsY[0]}${ends}` }));
      if (line.icon) {
        const img = svg('image', { class: 'cmap-icon', href: line.icon, x: tip - 20, y: rowsY[0] - 9, width: 18, height: 18 });
        img.addEventListener('error', () => img.remove());
        g.append(img);
      }
    } else {
      const x0 = trunkX + STATION / 2;
      const bend = (p.row - p.fromRow) * STEP;
      const start = p.row === p.fromRow ? `M${trunkX},${py}` : `M${trunkX},${py}H${x0}L${x0 + bend},${rowsY[0]}`;
      g.append(svg('path', { class: 'cmap-rail', d: `${start}H${lastX}${rowsY.slice(1).map((ry, r) => `M${p.x - p.box / 2 - 6},${rowsY[r]}V${ry}H${lastX}`).join('')}` }));
    }
    line.lessons.forEach((l, i) => {
      const { cx, cy } = at(i);
      g.append(box(l, cx, cy, p.box, line.bridge ? `bridge:${line.id}:${l.id}` : `lesson:${l.id}`, { w: p.pitch, h: STEP }, null, line.bridge ? `${line.label} ${l.code}` : `${noun} ${l.code}`));
    });
    if (p.label) g.append(text({ class: 'cmap-label', x: p.labelX, y: p.labelY, 'text-anchor': line.bridge ? 'end' : 'start' }, p.label));
    root.append(g);
  }

  data.trunk.forEach((l, i) => root.append(box(l, trunkX, ty(i), STATION, `lesson:${l.id}`, { w: STATION + 12, h: STEP }, l.code, `${noun} ${l.code}`)));
  return root;
}

/** Where a tap on the map leads. */
export type MapTarget = { lesson: string; bridge?: undefined } | { bridge: string; lesson: string };

const parseGo = (go: string): MapTarget | null => {
  const [kind, a, b] = go.split(':');
  if (kind === 'lesson' && a) return { lesson: a };
  if (kind === 'bridge' && a && b) return { bridge: a, lesson: b };
  return null;
};

/**
 * Scrolls a home page to a lesson's card in its tree, opening the branch or
 * bridge pill it is under, and flashes the card. False when it is not there.
 */
export function showInTree(root: ParentNode, to: MapTarget): boolean {
  const scope: ParentNode | null = to.bridge ? root.querySelector(`[data-bridge="${CSS.escape(to.bridge)}"]`) : root;
  if (!scope) return false;
  const node = scope.querySelector<HTMLElement>(to.bridge ? `[data-bridge-lesson="${CSS.escape(to.lesson)}"]` : `[data-lesson="${CSS.escape(to.lesson)}"]`);
  if (!node) return false;
  const rail = node.closest<HTMLElement>('.tree-rail');
  if (rail?.hidden) rail.parentElement?.querySelector<HTMLButtonElement>(':scope > .tree-pill')?.click();
  const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  node.scrollIntoView?.({ block: 'center', behavior: still ? 'auto' : 'smooth' });
  node.classList.remove('is-flash');
  void node.offsetWidth;
  node.classList.add('is-flash');
  setTimeout(() => node.classList.remove('is-flash'), 1800);
  return true;
}

/** The button's drawing: a trunk of three boxes with a branch. */
function mapGlyph(): SVGElement {
  return svg('svg', { class: 'cmap-glyph', viewBox: '0 0 22 22', 'aria-hidden': 'true' },
    svg('path', { class: 'cmap-glyph-line', d: 'M6 4V18M6 11H15' }),
    svg('rect', { class: 'cmap-glyph-done', x: 3, y: 1.5, width: 6, height: 6, rx: 1.6 }),
    svg('rect', { class: 'cmap-glyph-done', x: 3, y: 8, width: 6, height: 6, rx: 1.6 }),
    svg('rect', { class: 'cmap-glyph-open', x: 3.7, y: 15.2, width: 4.6, height: 4.6, rx: 1.3 }),
    svg('rect', { class: 'cmap-glyph-branch', x: 13.2, y: 8.7, width: 4.6, height: 4.6, rx: 1.3 }));
}

export interface CourseMapOptions {
  /** The map as it stands, read each time the drawer opens. */
  data: () => CourseMapData;
  /** Where a tap leads; the drawer has closed by then. */
  pick: (to: MapTarget) => void;
  /** Inside the Android app: the key shows Listened and the count says how many were heard. */
  listening?: boolean;
  /** What a lesson is called. Default "Lesson". */
  noun?: string;
}

/** The legend's sample box. */
function sample(state: MapState): SVGElement {
  const s = svg('svg', { class: 'cmap-sample', viewBox: '0 0 16 16', 'aria-hidden': 'true' });
  s.append(box({ id: '', code: '', title: '', state }, 8, 8, 13, '', { w: 0, h: 0 }, null, ''));
  return s;
}

/**
 * The map's button for the top bar, and its drawer: it slides in from the
 * right under the bar, over a shade that closes it, as do Escape and its ×.
 * It opens scrolled so Next is in view.
 */
export function courseMap(o: CourseMapOptions): { button: HTMLButtonElement; drawer: HTMLElement; open: () => void; close: () => void } {
  const noun = o.noun ?? 'Lesson';
  const body = el('div.cmap-body');
  const count = el('span.cmap-count');
  const closeButton = el('button.cmap-close', { type: 'button', 'aria-label': 'Close the map', onclick: () => close() }, '×') as HTMLButtonElement;
  const key = el('div.cmap-key', {},
    ...([['done', 'Done'], ...(o.listening ? [['heard', 'Listened']] : []), ['next', 'Next']] as [MapState, string][])
      .map(([s, words]) => el('span', {}, sample(s), words)));
  const drawer = el('aside.cmap', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Course map' },
    el('div.cmap-head', {}, el('h2.cmap-title', {}, 'Course map'), count, closeButton), body, key);
  const shade = el('div.cmap-shade', { onclick: () => close() });
  const button = el('button.cmap-button', { type: 'button', 'aria-label': 'Course map', title: 'Course map', 'aria-expanded': 'false', onclick: () => (drawer.isConnected ? close() : open()) }, mapGlyph()) as HTMLButtonElement;

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') close();
    const t = e.target as Element | null;
    if ((e.key === 'Enter' || e.key === ' ') && t?.closest?.('.cmap-box[role="button"]')) {
      e.preventDefault();
      go(t.closest('.cmap-box')!);
    }
  };
  const go = (g: Element) => {
    if (g.getAttribute('aria-disabled') === 'true') return;
    const to = parseGo(g.getAttribute('data-go') ?? '');
    if (!to) return;
    close();
    o.pick(to);
  };
  body.addEventListener('click', (e) => {
    const g = (e.target as Element).closest?.('.cmap-box');
    if (g) go(g);
  });

  function open(): void {
    const data = o.data();
    const all = [...data.trunk, ...data.lines.filter((l) => !l.bridge).flatMap((l) => l.lessons)].filter((l) => l.state !== 'coming');
    const done = all.filter((l) => l.state === 'done').length;
    const heard = all.filter((l) => l.state === 'heard').length;
    count.textContent = `${done} of ${all.length} done${o.listening && heard ? ` · ${heard} heard` : ''}`;
    const top = button.closest('.topbar')?.getBoundingClientRect().bottom ?? 0;
    drawer.style.top = `${Math.max(0, top)}px`;
    shade.style.top = drawer.style.top;
    document.body.append(shade, drawer);
    const width = Math.round(Math.min(374, (globalThis.innerWidth || 374) * 0.92)) - 32;
    body.replaceChildren(courseMapSvg(data, width, noun));
    button.setAttribute('aria-expanded', 'true');
    document.addEventListener('keydown', onKey);
    const next = body.querySelector<SVGGElement>('.cmap-box.is-next');
    if (next && body.scrollHeight > body.clientHeight) {
      const r = next.getBoundingClientRect();
      const b = body.getBoundingClientRect();
      body.scrollTop = Math.max(0, r.top - b.top - b.height / 3);
    }
    closeButton.focus({ preventScroll: true });
  }

  function close(): void {
    if (!drawer.isConnected) return;
    drawer.remove();
    shade.remove();
    button.setAttribute('aria-expanded', 'false');
    document.removeEventListener('keydown', onKey);
    button.focus({ preventScroll: true });
  }

  return { button, drawer, open, close };
}

/** A short course with no branches or bridges is all in view on its home page: no map for it. */
export const worthAMap = (d: CourseMapData): boolean => d.lines.length > 0 || d.trunk.length > 8;

/**
 * Puts the map's button in the top bar's right side, before the other
 * buttons, while a home page shows; returns what takes it away again, for
 * the view's cleanup. `page` is the home page's element, searched by
 * showInTree. Nothing happens without a top bar, or for a course too
 * small to need a map (worthAMap).
 */
export function courseMapButton(page: HTMLElement, o: Omit<CourseMapOptions, 'pick'> & { pick?: CourseMapOptions['pick'] }): () => void {
  const bar = document.querySelector('.topbar .topbar-right');
  if (!bar || !worthAMap(o.data())) return () => {};
  const map = courseMap({ ...o, pick: o.pick ?? ((to) => showInTree(page, to)) });
  bar.prepend(map.button);
  return () => {
    map.close();
    map.button.remove();
  };
}

