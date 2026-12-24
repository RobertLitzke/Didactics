// Figures a lesson sets up in its JSON alone, with no code in the course:
// a timeline, a tree, a scale comparison and a labelled plate. Each is a
// still, drawn from the block's "options", which hold its words and numbers:
//
//   { "type": "diagram", "id": "scale", "caption": "Thunder, by place",
//     "options": { "title": "Days a year with thunder", "items": [
//       { "label": "Fort Myers, Florida", "value": 90, "color": "sun" },
//       { "label": "Seattle, Washington", "value": 6, "color": "dew" } ] } }
//
// A course adds them to its figures once, `{ ...charts({ palette }), ...FIGURES }`,
// and every lesson can use them by id, as often as it likes. Since their
// words are in the lesson file, the course file (course.ts) carries them, and
// editing them there edits the drawing. A colour is a key of the palette
// handed in, or any CSS colour.
//
// They follow the figure rules: drawn on the paper, 400 units wide, as tall
// as their content needs, with the caption in the one text box under them.

import { el, svg } from './dom';
import { label, line, still } from './draw';
import type { FigureFactory, FigureHandle, Options } from './figure';
import { deep, ground, SHEET } from './sheet';
import { height as sayHeight, length as sayLength, type Units } from './units';

/** The ids the charts go by in a lesson's blocks. */
export const CHART_IDS = ['timeline', 'tree', 'scale', 'plate'] as const;
export type ChartId = (typeof CHART_IDS)[number];

export interface ChartsOptions {
  /** Colours by name, for "color" in the options; `ink`, `soft`, `paper` and `grid` are used if present. */
  palette?: Readonly<Record<string, string>>;
  /** Where a plate's "image" path is fetched from (asset.ts `assetFrom`); default the path as written. */
  asset?: (path: string) => string;
}

/** The colours the stylesheet's paper and ink use (styles/kit.css), and a few to tell things apart. */
const DEFAULT_PALETTE: Record<string, string> = {
  ink: '#2a2547',
  soft: '#6a5c80',
  paper: '#fffaf0',
  grid: 'rgba(42, 37, 71, 0.14)',
  rose: '#a8448f',
  teal: '#0e6a80',
  sun: '#e68999',
  good: '#3f9b6a',
  bad: '#c9473f',
};

/** The colours a chart cycles through when an item names none. */
const CYCLE = ['teal', 'rose', 'sun', 'good'];

const W = 400;

// ---- Options as a lesson writes them ----------------------------------------

/** Shared by every chart: a bold line over the drawing and a muted one under it. */
export interface Framing {
  title?: string;
  note?: string;
  /** What the colors mean, in a row under the title: one entry for each color used. */
  key?: { color: string; label: string }[];
}

/** What a scale comparison's values are, for showing them in the reader's units. */
export type Quantity = 'number' | 'length' | 'height';

export interface ScaleItem {
  label: string;
  value: number;
  /** Shown at the end of the bar in place of the value. */
  says?: string;
  color?: string;
  /** A label to pick out: bold, in the bar's colour. */
  bold?: boolean;
}

export interface ScaleOptions extends Framing {
  items: ScaleItem[];
  /** Written after each value ("days", "km/h"); not used with a `quantity`. */
  unit?: string;
  /** "length" and "height" values are metres, shown in the reader's units. Default "number". */
  quantity?: Quantity;
  /** Bars by ratio, for things a thousand times apart; the axis is marked at each power of ten. */
  log?: boolean;
  /** The value at the right end of an even scale, when it should reach past the longest bar. */
  max?: number;
}

/** How `scale-guess` draws its bars. */
export interface ScaleDraw {
  /** Items still to be guessed. */
  hide?: readonly number[];
  /** A dashed line down across the bars at a value, to judge them against. */
  mark?: { value: number; label: string };
  /** The least height of a row. */
  rowH?: number;
}

export interface TimelineEvent {
  /** When, as a number: a year, or millions of years ago with a negative sign. */
  at: number;
  /** For a span, when it ends. */
  to?: number;
  label: string;
  /** Shown in place of `at` ("spring 1931"). */
  when?: string;
  color?: string;
  bold?: boolean;
}

export interface TimelineOptions extends Framing {
  events: TimelineEvent[];
  /** Written after each `at` ("Ma", "BC"). */
  unit?: string;
  /** "time" (default) spaces events by how far apart they are; "even" gives each the same room. */
  spacing?: 'time' | 'even';
}

export interface TreeNode {
  label: string;
  /** A muted line after the label. */
  note?: string;
  color?: string;
  children?: TreeNode[];
}

export interface TreeOptions extends Framing {
  root: TreeNode;
  /** "across" (default): an outline, indented by depth, for any size. "down": the root on top, for a few leaves. */
  layout?: 'across' | 'down';
}

export interface PlateLabel {
  /** Where on the image the label points, from 0 (left, top) to 1 (right, bottom). */
  x: number;
  y: number;
  text: string;
  /** Which margin the label sits in; by default the side its point is nearer. */
  side?: 'left' | 'right';
}

export interface PlateOptions extends Framing {
  /** The picture, as a path next to the page or a URL. */
  image: string;
  /** The image's size in pixels, for its shape. */
  width: number;
  height: number;
  /** What the picture shows, for a screen reader. */
  alt?: string;
  /** Who made it, under the image. */
  credit?: string;
  labels: PlateLabel[];
}

// ---- Text --------------------------------------------------------------------

/** `title`, `text`, `sub` and `fine` are the charts' sizes, none under 11 px on a phone; the smaller three are kept for drawings of a course's own. */
const SIZE = { normal: 11, note: 10, small: 9, title: 15, text: 13, sub: 12.4, fine: 12.1 } as const;
export type Size = keyof typeof SIZE;

/** About how wide a run of text is: system fonts average a little over half their size. */
export function textWidth(text: string, size: Size, bold = false): number {
  const still = size === 'text' || size === 'sub' || size === 'fine';
  return text.length * SIZE[size] * (still ? (bold ? 0.585 : 0.53) : bold ? 0.6 : 0.55);
}

/** Lines of at most `width` units, broken between words. */
export function wrap(text: string, width: number, size: Size = 'normal', bold = false): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (line && textWidth(next, size, bold) > width) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines.length ? lines : [''];
}

export const lineHeight = (size: Size) => Math.round(SIZE[size] * 1.25);

/** Lines of text, the first baseline at y. */
export function block(x: number, y: number, lines: string[], size: Size, style: { bold?: boolean; soft?: boolean; anchor?: 'middle' | 'end'; fill?: string } = {}): SVGElement[] {
  if (size === 'normal' || size === 'note' || size === 'small') {
    const s = size === 'normal' ? undefined : size;
    return lines.map((t, i) => label(x, y + i * lineHeight(size), t, { size: s, ...style }));
  }
  return lines.map((t, i) => {
    const e = label(x, y + i * lineHeight(size), t, style);
    const px = `calc(${SIZE[size]}px * var(--type, 1))`;
    if (size === 'title') e.style.cssText = `font: 700 ${px} var(--head, var(--font))`;
    else e.style.fontSize = px;
    return e;
  });
}

// ---- Shared ------------------------------------------------------------------

export interface Kit {
  color: (name: string | undefined, i: number) => string;
  ink: string;
  soft: string;
  paper: string;
  grid: string;
  isColor: (name: string) => boolean;
  /** A color dark enough to carry words and thin lines on the ground, its hue kept. */
  deep: (color: string) => string;
}

export function kit(palette: Readonly<Record<string, string>>): Kit {
  const all = { ...DEFAULT_PALETTE, ...palette };
  const cycle = CYCLE.filter((k) => k in all).concat(Object.keys(palette).filter((k) => !['ink', 'soft', 'paper', 'grid'].includes(k)));
  const isColor = (name: string) => name in all || /^(#[0-9a-f]{3,8}|(rgb|rgba|hsl|hsla|var)\(.+\))$/i.test(name.trim());
  return {
    color: (name, i) => (name ? (all[name] ?? name) : all[cycle[i % cycle.length]] ?? all.ink),
    ink: all.ink,
    soft: all.soft,
    paper: all.paper,
    grid: all.grid,
    isColor,
    deep: (c) => deep(c, all.ink),
  };
}

/** The drawing, its title on top, its note underneath; `draw` lays out from `top` and returns where it ended. */
function chart(k: Kit, o: Framing, draw: (s: SVGSVGElement, top: number) => number, alt?: string): FigureHandle {
  const s = svg('svg') as SVGSVGElement;
  let y = 8;
  const title = o.title ? wrap(o.title, W - 24, 'title', true) : [];
  if (title.length) {
    s.append(...block(12, y + 15, title, 'title', { bold: true, fill: k.ink }));
    y += 6 + title.length * lineHeight('title');
  }
  if (o.key?.length) {
    let x = 12;
    o.key.forEach((e, i) => {
      const w = 26 + textWidth(e.label, 'sub');
      if (x > 12 && x + w > W - 8) [x, y] = [12, y + 18];
      s.append(svg('circle', { cx: x + 5, cy: y + 10, r: 5, fill: k.color(e.color, i) }), ...block(x + 15, y + 14, [e.label], 'sub', { fill: k.ink }));
      x += w + 6;
    });
    y += 22;
  }
  y = draw(s, y + 6);
  if (o.note) {
    const lines = wrap(o.note, W - 24, 'fine');
    s.append(...block(12, y + 15, lines, 'fine', { soft: true }));
    y += 6 + lines.length * lineHeight('fine');
  }
  const h = Math.ceil(y + 10);
  const d = still(W, h);
  ground(d.svg);
  d.svg.append(...Array.from(s.childNodes));
  if (alt) d.svg.setAttribute('aria-label', alt);
  return { node: d.node };
}

/** A factory for a chart, with its check, marked so a gallery shows every block that uses it. */
function made<O>(draw: (k: Kit, units: Units, o: O, asset: (p: string) => string) => FigureHandle, check: (o: Record<string, unknown>, k: Kit) => string[], palette: Readonly<Record<string, string>>, asset: (p: string) => string): FigureFactory {
  const k = kit(palette);
  const options = (o: Options | undefined) => (o && typeof o === 'object' ? check(o, k) : ['needs "options" to draw from']);
  const make = (ctx: Parameters<FigureFactory>[0], _goal?: string, o?: Options): FigureHandle => {
    if (options(o).length) return { node: el('div.fig-body.fig-still', {}, el('p.fig-readout', {}, options(o).join('; '))) };
    return draw(k, ctx.save.units, o as O, asset);
  };
  return Object.assign(make, { options, each: true as const });
}

// ---- Checks ------------------------------------------------------------------

export const isStr = (v: unknown): v is string => typeof v === 'string';
export const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

export function framing(o: Record<string, unknown>): string[] {
  const out: string[] = [];
  for (const k of ['title', 'note'] as const) if (o[k] !== undefined && !isStr(o[k])) out.push(`"${k}" should be text`);
  if (o.key !== undefined && !(Array.isArray(o.key) && o.key.every((e) => isStr(e?.color) && isStr(e?.label)))) out.push('"key" should be a list of { "color", "label" }');
  return out;
}

export function colorProblem(v: unknown, k: Kit, where: string): string[] {
  if (v === undefined) return [];
  return isStr(v) && k.isColor(v) ? [] : [`${where}: "color" should be a palette name or a CSS colour, not ${JSON.stringify(v)}`];
}

export function list(o: Record<string, unknown>, key: string): unknown[] | null {
  return Array.isArray(o[key]) && (o[key] as unknown[]).length ? (o[key] as unknown[]) : null;
}

// ---- Scale comparison --------------------------------------------------------

/** Two significant figures, for sizes far below a centimetre or an inch. */
const sig = (v: number) => Number(v.toPrecision(2)).toLocaleString('en-US', { maximumSignificantDigits: 2 });

/** A length in the reader's units, down to a cloud droplet: mm and µm, or fractions of an inch, below what units.ts says. */
function sayFine(m: number, units: Units): string {
  if (units === 'metric') return m >= 0.01 ? sayLength(m, units) : m >= 0.0001 ? `${sig(m * 1000)} mm` : `${sig(m * 1e6)} µm`;
  return m * 39.3701 >= 1 ? sayLength(m, units) : `${sig(m * 39.3701)} in`;
}

export function sayValue(v: number, o: ScaleOptions, units: Units): string {
  if (o.quantity === 'length') return sayFine(v, units);
  if (o.quantity === 'height') return sayHeight(v, units);
  return `${v.toLocaleString('en-US')}${o.unit ? ` ${o.unit}` : ''}`;
}

/** `hide` is an item still to be guessed: its bar is a dashed box of no particular length, and the others are drawn as if it were not there. Each item is a `g.fig-scale-row` holding its name, bar and value, with `data-x` where its bar starts and `data-y` and `data-h` for its row. */
export function drawScale(k: Kit, units: Units, o: ScaleOptions, how: number | ScaleDraw = {}): FigureHandle {
  const { hide = [], mark, rowH: least = 29 }: ScaleDraw = typeof how === 'number' ? { hide: [how] } : how;
  const hidden = (i: number) => hide.includes(i);
  return chart(k, o, (s, top) => {
    const says = o.items.map((it, i) => wrap(hidden(i) ? '?' : (it.says ?? sayValue(it.value, o, units)), 128, 'sub', true));
    const labels = o.items.map((it) => wrap(it.label, 138, 'sub', it.bold));
    const labelW = Math.min(138, Math.max(...labels.flatMap((ls, i) => ls.map((t) => textWidth(t, 'sub', o.items[i].bold) + 2))));
    const x0 = 12 + labelW + 8;
    const room = W - x0 - Math.max(...says.flat().map((t) => textWidth(t, 'sub', true))) - 16;
    const values = o.items.filter((_, i) => !hidden(i)).map((it) => it.value);
    const hi = Math.max(o.max ?? 0, ...values);
    let len: (v: number) => number;
    const ticks: number[] = [];
    if (o.log) {
      const lo = 10 ** Math.floor(Math.log10(Math.min(...values)));
      const top10 = 10 ** Math.ceil(Math.log10(hi));
      len = (v) => (Math.log10(v / lo) / Math.log10(top10 / lo)) * room;
      for (let t = lo; t <= top10 * 1.0001; t *= 10) ticks.push(t);
    } else len = (v) => (hi > 0 ? (Math.max(0, v) / hi) * room : 0);
    let y = top;
    const bars: SVGElement[] = [];
    /** Where each row's value is written, for the mark's line to pass it by. */
    const written: { from: number; to: number; y0: number; y1: number }[] = [];
    o.items.forEach((it, i) => {
      const rowH = Math.max(least, Math.max(labels[i].length, says[i].length) * lineHeight('sub') + 10);
      const c = k.color(it.color, i);
      const w = hidden(i) ? 34 : Math.max(3, len(it.value));
      const mid = y + rowH / 2;
      const first = (lines: string[]) => mid + 4 - ((lines.length - 1) * lineHeight('sub')) / 2;
      bars.push(svg('g', { class: 'fig-scale-row', 'data-x': x0, 'data-y': y.toFixed(1), 'data-h': rowH },
        svg('g', {}, ...block(x0 - 8, first(labels[i]), labels[i], 'sub', { anchor: 'end', bold: it.bold, fill: it.color && it.bold && !hidden(i) ? k.deep(c) : k.ink })),
        svg('path', { d: `M${x0} ${mid - 10}h${(w - 3).toFixed(1)}q3 0 3 3v14q0 3 -3 3h-${(w - 3).toFixed(1)}z`, ...(hidden(i) ? { fill: 'none', stroke: k.soft, 'stroke-width': 1.3, 'stroke-dasharray': '4 3' } : { fill: c }) }),
        svg('g', {}, ...block(x0 + w + 6, first(says[i]), says[i], 'sub', { bold: true, fill: k.ink })),
      ));
      written.push({ from: x0 + w + 2, to: x0 + w + 10 + Math.max(...says[i].map((t) => textWidth(t, 'sub', true))), y0: mid - 11, y1: mid + 11 });
      y += rowH;
    });
    // On a log axis a mark is left out where its words would run into the last one's.
    let free = -Infinity;
    for (const t of ticks) {
      const x = x0 + len(t);
      s.append(line(x, top, x, y + 4, k.grid, 1));
      const words = sayValue(t, o, units);
      const half = textWidth(words, 'fine') / 2;
      if (x - half < free) continue;
      free = x + half + 6;
      s.append(...block(x, y + 18, [words], 'fine', { soft: true, anchor: 'middle' }));
    }
    s.append(...bars, line(x0, top, x0, y, k.soft, 1.4));
    if (mark) {
      const x = x0 + len(mark.value);
      const half = textWidth(mark.label, 'fine', true) / 2;
      let from = top - 2;
      for (const r of [...written.filter((r) => x > r.from && x < r.to), { y0: y + 5, y1: y + 5 }]) {
        if (r.y0 > from) s.append(line(x, from, x, r.y0, k.ink, 1.4, { 'stroke-dasharray': '4 3' }));
        from = r.y1;
      }
      s.append(
        ...block(Math.max(half + 8, Math.min(W - half - 8, x)), y + 18, [mark.label], 'fine', { bold: true, anchor: 'middle' }));
    }
    return ticks.length || mark ? y + 22 : y;
  });
}

export function checkScale(o: Record<string, unknown>, k: Kit): string[] {
  const out = framing(o);
  const items = list(o, 'items');
  if (!items) return [...out, 'a scale needs "items", a list of { "label", "value" }'];
  items.forEach((raw, i) => {
    const it = (raw ?? {}) as Record<string, unknown>;
    const at = `item ${i + 1}`;
    if (!isStr(it.label)) out.push(`${at}: "label" should be text`);
    if (!isNum(it.value)) out.push(`${at}: "value" should be a number`);
    else if (o.log && it.value <= 0) out.push(`${at}: a log scale needs values above 0`);
    if (it.says !== undefined && !isStr(it.says)) out.push(`${at}: "says" should be text`);
    out.push(...colorProblem(it.color, k, at));
  });
  if (o.max !== undefined && !(isNum(o.max) && o.max > 0 && !o.log)) out.push('"max" should be a number above 0, on an even scale');
  if (o.unit !== undefined && !isStr(o.unit)) out.push('"unit" should be text');
  if (o.quantity !== undefined && !['number', 'length', 'height'].includes(o.quantity as string)) out.push('"quantity" should be "number", "length" or "height"');
  return out;
}

// ---- Timeline ------------------------------------------------------------------

export function sayWhen(e: TimelineEvent, o: TimelineOptions): string {
  if (e.when) return e.when;
  // Years read as years: 1931, not 1,931.
  const say = (t: number) => (Math.abs(t) >= 10000 ? t.toLocaleString('en-US') : String(t)).replace('-', '−');
  return `${say(e.at)}${e.to !== undefined && e.to !== e.at ? `–${say(e.to)}` : ''}${o.unit ? ` ${o.unit}` : ''}`;
}

/** Where to put rows of given heights so each is as near as can be to where it wants to be and none overlap. */
export function settle(want: number[], heights: number[], top: number): number[] {
  // Rows that would overlap move as one block, centred on what its rows want.
  const blocks: { from: number; n: number; sum: number }[] = [];
  const before = heights.map((_, i) => heights.slice(0, i).reduce((a, b) => a + b, 0));
  const place = (b: { n: number; sum: number }) => Math.max(top, b.sum / b.n);
  want.forEach((w, i) => {
    blocks.push({ from: i, n: 1, sum: w - before[i] });
    while (blocks.length > 1 && place(blocks[blocks.length - 2]) > place(blocks[blocks.length - 1])) {
      const last = blocks.pop()!;
      const to = blocks[blocks.length - 1];
      to.n += last.n;
      to.sum += last.sum;
    }
  });
  return blocks.flatMap((b) => Array.from({ length: b.n }, (_, i) => place(b) + before[b.from + i]));
}

/** Round times to mark on the axis: three to seven of them. */
export function marks(from: number, to: number): number[] {
  const rough = (to - from) / 6;
  const ten = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((m) => m * ten).find((m) => m >= rough)!;
  const out: number[] = [];
  for (let t = Math.ceil(from / step - 1e-9) * step; t <= to + step * 1e-6; t += step) out.push(Number(t.toPrecision(10)));
  return out;
}

function drawTimeline(k: Kit, _units: Units, o: TimelineOptions): FigureHandle {
  return chart(k, o, (s, top) => {
    const events = [...o.events].sort((a, b) => a.at - b.at);
    const whens = events.map((e) => sayWhen(e, o));
    const from = events[0].at;
    const to = Math.max(...events.map((e) => e.to ?? e.at));
    const even = o.spacing === 'even' || to === from;
    // Marks on the axis, when its numbers are ones a reader knows: a unit, plain years, or dates that show as they are.
    const known = !even && (!!o.unit || events.some((e) => !e.when) || (from > 1000 && to < 2100));
    const ticks = known && (to - from > 4 || !!o.unit) ? marks(from, to) : [];
    const plain = (t: number) => (Math.abs(t) >= 10000 ? t.toLocaleString('en-US') : String(t)).replace('-', '−');
    const axis = ticks.length ? 20 + Math.max(...ticks.map((t) => textWidth(plain(t), 'fine'))) + 8 : 18;
    const x = axis + 24;
    // The dates have a column of their own when they are short; long ones go over their words.
    const widest = Math.max(...whens.map((t) => textWidth(t, 'text', true)));
    const beside = widest <= 78;
    const textX = beside ? x + widest + 8 : x;
    const lines = events.map((e) => wrap(e.label, W - textX - 10, 'text', e.bold));
    const lh = lineHeight('text');
    const heights = lines.map((l) => (l.length + (beside ? 0 : 1)) * lh + 7);
    const total = heights.reduce((a, b) => a + b, 0);
    // Long enough that the words, set by time, have room on average.
    let length = Math.max(150, total * 1.12);
    const yOf = (t: number) => top + 10 + ((t - from) / (to - from)) * length;
    const lay = () => {
      const want = events.map((e, i) => (even ? top + heights.slice(0, i).reduce((a, b) => a + b, 0) : yOf(e.at) - lh / 2 - 1));
      const at = settle(want, heights, top);
      return { at, off: Math.max(...at.map((y, i) => Math.abs(y - want[i]))) };
    };
    let { at, off } = lay();
    // A crowded stretch pushes its words off their dates; a longer axis lets them stand level again, up to half as long again.
    for (const most = length * 1.5; !even && off > 12 && length < most; ) {
      length = Math.min(most, length * 1.08);
      ({ at, off } = lay());
    }
    const pointOf = (e: TimelineEvent, i: number) => (even ? at[i] + lh / 2 + 1 : yOf(e.at));
    const end = Math.max(at[at.length - 1] + heights[heights.length - 1], even ? 0 : yOf(to) + 8);
    s.append(line(axis, pointOf(events[0], 0), axis, even ? pointOf(events[events.length - 1], events.length - 1) : yOf(to), k.soft, 2));
    ticks.forEach((t) => {
      const y = yOf(t);
      s.append(line(axis - 8, y, axis, y, k.soft, 1.2), ...block(axis - 12, y + 4, [plain(t)], 'fine', { soft: true, anchor: 'end' }));
    });
    // Spans under the dots, so a dot inside one still shows.
    events.forEach((e) => {
      if (e.to !== undefined && !even) s.append(svg('rect', { x: axis - 4, y: yOf(e.at), width: 8, height: Math.max(4, yOf(e.to) - yOf(e.at)), rx: 4, fill: e.color ? k.color(e.color, 0) : k.ink, opacity: 0.45 }));
    });
    events.forEach((e, i) => {
      const c = e.color ? k.color(e.color, 0) : k.ink;
      const y = pointOf(e, i);
      const base = at[i] + lh - 3;
      s.append(
        line(axis, y, x - 5, base - 4.5, c, 1.4, { opacity: 0.75 }),
        svg('circle', { cx: axis, cy: y, r: 4.6, fill: c, stroke: SHEET, 'stroke-width': 1.4 }),
        ...block(x, base, [whens[i]], 'text', { bold: true, fill: k.deep(c) }),
        ...block(textX, base + (beside ? 0 : lh), lines[i], 'text', { bold: e.bold, fill: k.ink }),
      );
    });
    return end;
  });
}

export function checkTimeline(o: Record<string, unknown>, k: Kit): string[] {
  const out = framing(o);
  const events = list(o, 'events');
  if (!events) return [...out, 'a timeline needs "events", a list of { "at", "label" }'];
  events.forEach((raw, i) => {
    const e = (raw ?? {}) as Record<string, unknown>;
    const at = `event ${i + 1}`;
    if (!isNum(e.at)) out.push(`${at}: "at" should be a number`);
    if (e.to !== undefined && !(isNum(e.to) && isNum(e.at) && e.to >= e.at)) out.push(`${at}: "to" should be a number no earlier than "at"`);
    if (!isStr(e.label)) out.push(`${at}: "label" should be text`);
    if (e.when !== undefined && !isStr(e.when)) out.push(`${at}: "when" should be text`);
    out.push(...colorProblem(e.color, k, at));
  });
  if (o.unit !== undefined && !isStr(o.unit)) out.push('"unit" should be text');
  if (o.spacing !== undefined && !['time', 'even'].includes(o.spacing as string)) out.push('"spacing" should be "time" or "even"');
  return out;
}

// ---- Tree ----------------------------------------------------------------------

const leaves = (n: TreeNode): number => (n.children?.length ? n.children.reduce((t, c) => t + leaves(c), 0) : 1);
const depthOf = (n: TreeNode): number => 1 + Math.max(0, ...(n.children ?? []).map(depthOf));

/** Most leaves a tree drawn downward can hold and still be read on a phone. */
const DOWN_LEAVES = 6;

function drawTree(k: Kit, _units: Units, o: TreeOptions): FigureHandle {
  return chart(k, o, (s, top) => (o.layout === 'down' ? treeDown(s, top, k, o.root) : treeAcross(s, top, k, o.root)));
}

/** An outline: each node a row, indented by depth, joined to its parent by a bend. A short note sits on its node's own line. */
function treeAcross(s: SVGSVGElement, top: number, k: Kit, root: TreeNode): number {
  const indent = 22;
  let y = top;
  const row = (n: TreeNode, depth: number, i: number, inherited?: string): number => {
    const x = 18 + depth * indent;
    const bold = depth === 0 || !!n.children?.length;
    const color = n.color ?? inherited;
    const c = color ? k.color(color, i) : k.ink;
    const room = W - x - 22;
    const words = wrap(n.label, room, 'text', bold);
    const used = textWidth(words[0], 'text', bold) + 8;
    const inline = !!n.note && words.length === 1 && used + textWidth(n.note, 'fine') <= room;
    const notes = n.note && !inline ? wrap(n.note, room, 'fine') : [];
    const mid = y + 10;
    const named = block(x + 11, mid + 4.5, words, 'text', { bold, fill: k.ink });
    if (inline) {
      // In the name's own text, so it follows the name however wide the font sets it.
      const t = svg('tspan', { dx: 8, fill: k.soft });
      t.style.cssText = `font-size: calc(${SIZE.fine}px * var(--type, 1)); font-weight: 500`;
      t.textContent = n.note!;
      named[0].append(t);
    }
    s.append(
      svg('circle', { cx: x, cy: mid, r: depth === 0 ? 6 : 4.6, fill: c }),
      ...named,
      ...block(x + 11, mid + 4 + words.length * lineHeight('text'), notes, 'fine', { soft: true }),
    );
    y += 10 + words.length * lineHeight('text') + notes.length * lineHeight('fine');
    const own: SVGElement[] = [];
    (n.children ?? []).forEach((child, j) => {
      const cy = row(child, depth + 1, j, color);
      const cc = (child.color ?? color) ? k.color(child.color ?? color, j) : k.soft;
      own.push(svg('path', { d: `M${x} ${mid + 6}V${cy - 7}Q${x} ${cy} ${x + 7} ${cy}H${x + indent - 6}`, fill: 'none', stroke: cc, 'stroke-width': 1.6, opacity: 0.75 }));
    });
    s.prepend(...own);
    return mid;
  };
  row(root, 0, 0);
  return y;
}

/** The root on top and each generation under it, the leaves sharing the width. */
function treeDown(s: SVGSVGElement, top: number, k: Kit, root: TreeNode): number {
  const slot = (W - 16) / leaves(root);
  // Each generation is as tall as its wordiest node.
  const levels: number[] = [];
  const measure = (n: TreeNode, depth: number, width: number) => {
    const h = wrap(n.label, width - 6, 'sub', true).length * lineHeight('sub') + (n.note ? wrap(n.note, width - 6, 'fine').length * lineHeight('fine') : 0);
    levels[depth] = Math.max(levels[depth] ?? 0, h);
    for (const c of n.children ?? []) measure(c, depth + 1, leaves(c) * slot);
  };
  measure(root, 0, W - 16);
  const gap = 26;
  const yAt = levels.map((_, d) => top + levels.slice(0, d).reduce((a, b) => a + b + gap, 0));
  const place = (n: TreeNode, depth: number, left: number, i: number, inherited?: string): number => {
    const width = leaves(n) * slot;
    const cx = left + width / 2;
    const color = n.color ?? inherited;
    const y = yAt[depth];
    const words = wrap(n.label, width - 6, 'sub', true);
    s.append(...block(cx, y + 12, words, 'sub', { bold: true, anchor: 'middle', fill: color ? k.deep(k.color(color, i)) : undefined }));
    if (n.note) s.append(...block(cx, y + 12 + words.length * lineHeight('sub'), wrap(n.note, width - 6, 'fine'), 'fine', { soft: true, anchor: 'middle' }));
    let at = left;
    const bottom = y + levels[depth] + 4;
    (n.children ?? []).forEach((c, j) => {
      const ccx = place(c, depth + 1, at, j, color);
      const mid = bottom + (gap - 8) / 2;
      s.append(svg('polyline', { points: `${cx},${bottom} ${cx},${mid} ${ccx},${mid} ${ccx},${yAt[depth + 1] - 2}`, fill: 'none', stroke: k.soft, 'stroke-width': 1.2 }));
      at += leaves(c) * slot;
    });
    return cx;
  };
  place(root, 0, 8, 0);
  return yAt[yAt.length - 1] + levels[levels.length - 1] + 6;
}

function checkTree(o: Record<string, unknown>, k: Kit): string[] {
  const out = framing(o);
  const node = (raw: unknown, at: string) => {
    const n = (raw ?? {}) as Record<string, unknown>;
    if (!isStr(n.label)) out.push(`${at}: "label" should be text`);
    if (n.note !== undefined && !isStr(n.note)) out.push(`${at}: "note" should be text`);
    out.push(...colorProblem(n.color, k, at));
    if (n.children === undefined) return;
    if (!Array.isArray(n.children)) return void out.push(`${at}: "children" should be a list`);
    n.children.forEach((c, i) => node(c, `${at} > ${isStr((c as TreeNode)?.label) ? (c as TreeNode).label : i + 1}`));
  };
  if (!o.root || typeof o.root !== 'object') return [...out, 'a tree needs a "root": { "label", "children" }'];
  node(o.root, isStr((o.root as TreeNode).label) ? (o.root as TreeNode).label : 'root');
  if (o.layout !== undefined && !['across', 'down'].includes(o.layout as string)) out.push('"layout" should be "across" or "down"');
  if (o.layout === 'down' && !out.length) {
    const n = leaves(o.root as TreeNode);
    if (n > DOWN_LEAVES) out.push(`has ${n} leaves, too many to draw downward on a phone (at most ${DOWN_LEAVES}); use "layout": "across"`);
    if (depthOf(o.root as TreeNode) > 4) out.push('is more than 4 deep to draw downward; use "layout": "across"');
  }
  return out;
}

// ---- Labelled plate ------------------------------------------------------------

function drawPlate(k: Kit, _units: Units, o: PlateOptions, asset: (p: string) => string): FigureHandle {
  const sides = o.labels.map((l) => l.side ?? (l.x < 0.5 ? 'left' : 'right'));
  const left = sides.includes('left');
  const right = sides.includes('right');
  const margin = 96;
  const iw = W - (left ? margin : 8) - (right ? margin : 8);
  const ix = left ? margin : 8;
  const ih = (iw * o.height) / o.width;
  let ready: Promise<void> | undefined;
  const handle = chart(k, o, (s, top) => {
    const href = asset(o.image);
    s.append(svg('rect', { x: ix, y: top, width: iw, height: ih, fill: k.grid }));
    const img = svg('image', { href, x: ix, y: top, width: iw, height: ih, preserveAspectRatio: 'xMidYMid slice' });
    s.append(img);
    ready = loaded(href);
    // Each margin's labels in order down the page, spread so none overlap.
    for (const side of ['left', 'right'] as const) {
      const mine = o.labels.map((l, i) => ({ l, i })).filter(({ i }) => sides[i] === side).sort((a, b) => a.l.y - b.l.y);
      let next = top;
      for (const { l } of mine) {
        const words = wrap(l.text, margin - 14, 'sub', true);
        const h = words.length * lineHeight('sub');
        const px = ix + l.x * iw;
        const py = top + l.y * ih;
        const y = Math.max(next, py - h / 2 + 2);
        next = y + h + 6;
        const tx = side === 'left' ? ix - 8 : ix + iw + 8;
        const anchor = side === 'left' ? 'end' : undefined;
        const ly = y + h / 2 - 3;
        s.append(
          svg('polyline', { points: `${tx + (side === 'left' ? 2 : -2)},${ly} ${side === 'left' ? ix + 4 : ix + iw - 4},${ly} ${px},${py}`, fill: 'none', stroke: k.paper, 'stroke-width': 3, opacity: 0.8 }),
          svg('polyline', { points: `${tx + (side === 'left' ? 2 : -2)},${ly} ${side === 'left' ? ix + 4 : ix + iw - 4},${ly} ${px},${py}`, fill: 'none', stroke: k.ink, 'stroke-width': 1 }),
          svg('circle', { cx: px, cy: py, r: 3, fill: k.ink, stroke: k.paper, 'stroke-width': 1.5 }),
          ...block(tx, y + 10, words, 'sub', { bold: true, anchor, fill: k.ink }),
        );
      }
    }
    let y = top + ih;
    if (o.credit) {
      s.append(...block(ix + iw, y + 14, [o.credit], 'fine', { soft: true, anchor: 'end' }));
      y += 16;
    }
    return y;
  }, o.alt);
  return { ...handle, ready };
}

/** Settles once the image has loaded or failed, so a screenshot shows it; at once where nothing loads images. */
export function loaded(href: string): Promise<void> | undefined {
  if (typeof Image === 'undefined' || typeof navigator === 'undefined' || /happy-?dom|jsdom/i.test(navigator.userAgent)) return undefined;
  return new Promise((done) => {
    const i = new Image();
    i.onload = i.onerror = () => done();
    i.src = href;
  });
}

function checkPlate(o: Record<string, unknown>): string[] {
  const out = framing(o);
  if (!isStr(o.image) || !o.image) out.push('a plate needs an "image" path');
  for (const key of ['width', 'height'] as const) if (!(isNum(o[key]) && o[key] > 0)) out.push(`"${key}" should be the image's ${key} in pixels`);
  for (const key of ['alt', 'credit'] as const) if (o[key] !== undefined && !isStr(o[key])) out.push(`"${key}" should be text`);
  const labels = list(o, 'labels');
  if (!labels) return [...out, 'a plate needs "labels", a list of { "x", "y", "text" }'];
  labels.forEach((raw, i) => {
    const l = (raw ?? {}) as Record<string, unknown>;
    const at = `label ${i + 1}`;
    for (const key of ['x', 'y'] as const) if (!(isNum(l[key]) && l[key] >= 0 && l[key] <= 1)) out.push(`${at}: "${key}" should be from 0 to 1, across the image`);
    if (!isStr(l.text)) out.push(`${at}: "text" should be text`);
    if (l.side !== undefined && l.side !== 'left' && l.side !== 'right') out.push(`${at}: "side" should be "left" or "right"`);
  });
  return out;
}

// ---- The set -------------------------------------------------------------------

/**
 * The charts, by the ids lessons use, drawn in `palette` (keys a lesson can
 * name as a "color"). Spread them under the course's own figures, so a
 * course figure of the same id wins.
 */
export function charts(o: ChartsOptions = {}): Record<ChartId, FigureFactory> {
  const palette = o.palette ?? {};
  const asset = o.asset ?? ((p: string) => p);
  return {
    timeline: made(drawTimeline, checkTimeline, palette, asset),
    tree: made(drawTree, checkTree, palette, asset),
    scale: made((k, units, o: ScaleOptions) => drawScale(k, units, o), checkScale, palette, asset),
    plate: made(drawPlate, checkPlate, palette, asset),
  };
}
