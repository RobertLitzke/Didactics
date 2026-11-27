// How the reader likes to read, on every course of a site and its catalog:
// the size of the type and the look, Course (the course's own colours),
// Paper (light pages) or Night (dark pages and dark paper). Both are kept
// once per site under READING_KEY, so a change in one course is there in
// every other, and in a tab already open.
//
// The look and the size live on <html>: `data-look="paper" | "night"` (none
// for Course) and `--reading-scale`, which kit.css multiplies the root font
// size by. kit.css derives Paper's and Night's surfaces and ink from the
// course's own tokens, keeping its accent hues; figures keep the course's
// colours in every look, so nothing drawn for light paper goes dark.
//
// The build puts READING_BOOT in the page's <head> (vite.ts readingBoot), so
// the look is set before the first paint. readingButton() is the "Aa" popover
// for a top bar; readingSection() the same controls for a Settings page.

import { el } from './dom';
import { READING_BOOT, READING_KEY } from './reading-boot';

export { READING_BOOT, READING_KEY };

export type Look = 'course' | 'paper' | 'night';

export interface Reading {
  look: Look;
  /** The type size as a multiple of the course's own, one of READING_SIZES. */
  size: number;
}

export const READING_SIZES = [0.9, 1, 1.1, 1.2, 1.35, 1.5] as const;

export const LOOKS: readonly { value: Look; label: string }[] = [
  { value: 'course', label: 'Course' },
  { value: 'paper', label: 'Paper' },
  { value: 'night', label: 'Night' },
];

const EVENT = 'didactics:reading';
const DEFAULT: Reading = { look: 'course', size: 1 };

/** The nearest of READING_SIZES. */
function nearestSize(n: number): number {
  return READING_SIZES.reduce((best, s) => (Math.abs(s - n) < Math.abs(best - n) ? s : best), 1);
}

/** What is kept, or Course at the course's own size; anything odd reads as the default. */
export function readReading(storage: Pick<Storage, 'getItem'> | undefined = safeStorage()): Reading {
  try {
    const raw = JSON.parse(storage?.getItem(READING_KEY) ?? '{}') as Partial<Reading>;
    const look = LOOKS.some((l) => l.value === raw.look) ? raw.look! : 'course';
    const size = typeof raw.size === 'number' && Number.isFinite(raw.size) ? nearestSize(raw.size) : 1;
    return { look, size };
  } catch {
    return { ...DEFAULT };
  }
}

function safeStorage(): Storage | undefined {
  try {
    return typeof localStorage === 'undefined' ? undefined : localStorage;
  } catch {
    return undefined;
  }
}

/** Puts the look and size on <html>, and the bar colour of an installed app to match. */
export function applyReading(r: Reading, doc: Document = document): void {
  const html = doc.documentElement;
  if (r.look === 'course') html.removeAttribute('data-look');
  else html.setAttribute('data-look', r.look);
  if (r.size === 1) html.style.removeProperty('--reading-scale');
  else html.style.setProperty('--reading-scale', String(r.size));
  themeColor(doc);
}

/**
 * The <meta name="theme-color"> (the phone's status bar in an installed app)
 * follows the page's background. The course's own colour is kept the first
 * time, to go back to.
 */
function themeColor(doc: Document): void {
  const meta = doc.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (!meta || !doc.body || typeof getComputedStyle !== 'function') return;
  meta.dataset.course ??= meta.content;
  const look = doc.documentElement.getAttribute('data-look');
  if (!look) {
    meta.content = meta.dataset.course;
    return;
  }
  const bg = getComputedStyle(doc.body).backgroundColor;
  if (bg && bg !== 'transparent' && !bg.startsWith('rgba(0, 0, 0, 0')) meta.content = bg;
}

/** Keeps the choice for every course on the site, applies it here, and tells this page's controls. */
export function saveReading(r: Reading, storage: Pick<Storage, 'setItem'> | undefined = safeStorage()): void {
  try {
    storage?.setItem(READING_KEY, JSON.stringify(r));
  } catch {
    // Private browsing: it holds for this page only.
  }
  applyReading(r);
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(EVENT, { detail: r }));
}

let watching = false;
/**
 * Applies what is kept (again: the boot script did it before paint, and the
 * theme colour needs the stylesheet), and follows a change made in another tab.
 * Safe to call more than once.
 */
export function useReading(): void {
  if (typeof window === 'undefined') return;
  applyReading(readReading());
  if (watching) return;
  watching = true;
  window.addEventListener('storage', (e) => {
    if (e.key !== READING_KEY) return;
    const r = readReading();
    applyReading(r);
    window.dispatchEvent(new CustomEvent(EVENT, { detail: r }));
  });
}

/** "110%". */
const percent = (n: number) => `${Math.round(n * 100)}%`;

/**
 * The controls themselves: text size (smaller, the size, larger) and the look
 * (Course, Paper, Night). Each set follows changes made by any other.
 */
export function readingControls(): HTMLElement {
  let r = readReading();
  const shown = el('output.reading-size-now', { 'aria-live': 'polite' });
  const smaller = el('button.reading-step', { type: 'button', 'aria-label': 'Smaller text', onclick: () => step(-1) }, el('span', { style: 'font-size: 0.8em' }, 'A'), '−') as HTMLButtonElement;
  const larger = el('button.reading-step', { type: 'button', 'aria-label': 'Larger text', onclick: () => step(1) }, el('span', { style: 'font-size: 1.15em' }, 'A'), '+') as HTMLButtonElement;
  const looks = LOOKS.map((l) =>
    el('button', { type: 'button', 'aria-pressed': 'false', className: `look-${l.value}`, onclick: () => set({ ...r, look: l.value }) }, el('i.look-swatch', { 'aria-hidden': 'true' }), l.label) as HTMLButtonElement,
  );
  const paint = () => {
    const at = READING_SIZES.indexOf(r.size as (typeof READING_SIZES)[number]);
    shown.textContent = percent(r.size);
    smaller.disabled = at <= 0;
    larger.disabled = at >= READING_SIZES.length - 1;
    looks.forEach((b, i) => {
      const on = LOOKS[i].value === r.look;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    });
  };
  const set = (next: Reading) => {
    r = next;
    saveReading(r);
    paint();
  };
  const step = (by: number) => {
    const at = READING_SIZES.indexOf(r.size as (typeof READING_SIZES)[number]);
    const next = READING_SIZES[Math.min(READING_SIZES.length - 1, Math.max(0, at + by))];
    if (next !== r.size) set({ ...r, size: next });
  };
  const node = el('div.reading-controls', {},
    el('div.reading-row', {}, el('span.reading-label', {}, 'Text size'),
      el('div.reading-size', { role: 'group', 'aria-label': 'Text size' }, smaller, shown, larger)),
    el('div.reading-row', {}, el('span.reading-label', {}, 'Look'),
      el('div.reading-looks', { role: 'group', 'aria-label': 'Look' }, looks)),
  );
  if (typeof window !== 'undefined') {
    // A page drawn again makes new controls; the old ones let go once gone.
    let seen = false;
    const follow = (e: Event) => {
      if (node.isConnected) seen = true;
      else if (seen) return window.removeEventListener(EVENT, follow);
      r = (e as CustomEvent<Reading>).detail;
      paint();
    };
    window.addEventListener(EVENT, follow);
  }
  paint();
  return node;
}

/**
 * The "Aa" button for a top bar: a small popover holding readingControls().
 * It closes on a tap elsewhere or Escape. `more` is a link under the
 * controls, such as the site's settings page.
 */
export function readingButton(o: { more?: { href: string; label: string } } = {}): HTMLDetailsElement {
  const node = el('details.reading', {},
    el('summary', { 'aria-label': 'Text size and look', title: 'Text size and look' }, el('span.reading-aa', { 'aria-hidden': 'true' }, 'A', el('small', {}, 'a'))),
    el('div.reading-pop', {},
      readingControls(),
      o.more ? el('a.reading-more', { href: o.more.href }, o.more.label) : null),
  ) as HTMLDetailsElement;
  if (typeof document !== 'undefined') {
    document.addEventListener('pointerdown', (e) => {
      if (node.open && !node.contains(e.target as Node)) node.open = false;
    });
    node.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && node.open) {
        node.open = false;
        node.querySelector('summary')?.focus();
      }
    });
  }
  return node;
}

/** The controls as a section of a Settings page, under a heading. */
export function readingSection(o: { note?: string; site?: { href: string; label: string } } = {}): HTMLElement {
  return el('section.reading-section', {},
    el('h2', {}, 'Reading'),
    el('p.muted', {}, o.note ?? 'The text size and look apply to every course on this site. Paper makes the pages light and Night makes them dark. Each course keeps its accent colours, and figures keep their own colours.'),
    readingControls(),
    o.site ? el('p', {}, el('a.reading-more', { href: o.site.href }, o.site.label)) : null,
  );
}
