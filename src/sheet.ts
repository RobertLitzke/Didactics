// The ground every chart and map from a lesson's JSON stands on, and colors
// that can be read on it. The ground is the course's own paper, a little
// darker at the foot, with a film of grain. It is mixed from the tokens a
// course already has (--paper, --panel, --panel-2); one that wants the exact
// ground of its other drawings sets --sheet (top) and --sheet-2 (foot).

/** The top and the foot of the ground, as CSS colors. */
export const SHEET = 'var(--sheet, color-mix(in oklab, var(--paper, #fffaf0) 45%, var(--panel, #f6e7c8)))';
export const SHEET_2 = 'var(--sheet-2, color-mix(in oklab, var(--panel, #f6e7c8) 72%, var(--panel-2, #ead3b2)))';

let grainTile: string | undefined;
/** One small square of grain, painted once and laid as a background; nothing where there is no canvas. */
function grain(): string {
  if (grainTile !== undefined) return grainTile;
  grainTile = '';
  const c = typeof document === 'undefined' ? null : document.createElement('canvas');
  const g = c?.getContext?.('2d');
  if (!c || !g?.createImageData) return grainTile;
  c.width = c.height = 160;
  const im = g.createImageData(160, 160);
  let seed = 77;
  const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < im.data.length; i += 4) {
    const v = rng() + rng() - 1;
    const up = v > 0 ? 255 : 0;
    im.data.set([up, up * 0.95, up * 0.85, Math.abs(v) ** 1.5 * (v > 0 ? 17 : 31)], i);
  }
  g.putImageData(im, 0, 0);
  grainTile = `url(${c.toDataURL()}), `;
  return grainTile;
}

/** Lays the ground behind a drawing, and lets its words keep their size on a wide screen (`.fig-chart` in kit.css). */
export function ground<E extends SVGElement | HTMLElement>(drawing: E): E {
  drawing.classList.add('fig-chart');
  drawing.style.background = `${grain()}linear-gradient(${SHEET}, ${SHEET_2})`;
  // One grain to a device pixel.
  if (grain()) drawing.style.backgroundSize = `${160 / Math.min(2, globalThis.devicePixelRatio || 1)}px, auto`;
  return drawing;
}

/** As dark as any course's ground gets: a color that reads on this reads on all of them. */
const DARKEST = [218, 211, 198];

/** The red, green and blue of a hex, rgb() or var() color; nothing for one that has to be left as it is. */
function channels(color: string): number[] | null {
  const c = color.trim();
  const token = c.match(/^var\((--[\w-]+)\)$/);
  if (token) {
    const v = typeof document === 'undefined' ? '' : getComputedStyle(document.documentElement).getPropertyValue(token[1]).trim();
    return v && !v.startsWith('var') ? channels(v) : null;
  }
  const hex = c.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i)?.[1];
  if (hex) return (hex.length === 3 ? [...hex].map((h) => h + h) : hex.match(/../g)!).map((h) => parseInt(h, 16));
  return c.match(/^rgb\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)\s*\)$/)?.slice(1).map(Number) ?? null;
}

const light = (rgb: readonly number[]) => {
  const [r, g, b] = rgb.map((x) => x / 255).map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** `color` darkened toward `ink` by the least that lets it carry words on the ground (4.5 to 1), its hue kept. */
export function deep(color: string, ink = '#2a2547'): string {
  const from = channels(color);
  const to = channels(ink);
  if (!from || !to) return color;
  for (let t = 0; t < 1; t += 0.04) {
    const c = from.map((x, i) => Math.round(x + (to[i] - x) * t));
    if ((light(DARKEST) + 0.05) / (light(c) + 0.05) >= 4.5) return t ? `#${c.map((x) => x.toString(16).padStart(2, '0')).join('')}` : color;
  }
  return ink;
}
