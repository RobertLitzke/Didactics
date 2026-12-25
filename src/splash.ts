// A poster as a loading screen. It stays up for a moment even when the app
// is ready at once, because a poster that flashes past reads as a glitch, and
// a tap takes it away early. It shows once a session: a reader coming back
// to the course in the same tab, or opening a link into it, goes straight in.

import { el } from './dom';

export interface SplashOptions {
  /** The poster image. */
  src: string;
  /** What the poster says, for screen readers. */
  alt: string;
  /** The shortest time it stays up, in ms. */
  minMs?: number;
  /** The sessionStorage key that notes it was shown; one per course. */
  key?: string;
}

/** True the first time in this tab's session for `key`, and notes it. */
function firstTime(key: string): boolean {
  try {
    if (sessionStorage.getItem(key)) return false;
    sessionStorage.setItem(key, '1');
  } catch {
    // Storage blocked: show it every time, as before.
  }
  return true;
}

export function showSplash({ src, alt, minMs = 1600, key = 'didactics.splash' }: SplashOptions): void {
  if (!firstTime(key)) return;
  // A link into a lesson or another page: the reader wants that, not the poster.
  if (location.hash && !/^#\/?(home)?$/.test(location.hash)) return;
  const img = el('img', { src, alt, decoding: 'async' }) as HTMLImageElement;
  const node = el('div.splash', { role: 'img', 'aria-label': alt }, img);
  document.body.append(node);
  const started = performance.now();
  let gone = false;
  const hide = () => {
    if (gone) return;
    gone = true;
    node.classList.add('out');
    node.addEventListener('transitionend', () => node.remove(), { once: true });
    // In case the transition never fires (reduced motion, a background tab).
    setTimeout(() => node.remove(), 800);
  };
  node.addEventListener('click', hide);
  const ready = img.complete ? Promise.resolve() : new Promise<void>((r) => { img.onload = img.onerror = () => r(); });
  void ready.then(() => setTimeout(hide, Math.max(0, minMs - (performance.now() - started))));
}
