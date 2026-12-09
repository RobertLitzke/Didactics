// The few controls a course page shows inside the Courses Android app, and
// only there (native.ts): Listen and Add to playlist on a lesson, a
// headphones mark on a heard lesson, its Lab link while the lab waits, and on
// the course home a line for the lab queue and a button to queue the course.
// On the plain web nativeApp() is null and none of these is drawn.

import { el, svg, type Child } from './dom';
import type { Heard } from './listening';
import type { NativeApp } from './native';

/** A small pair of headphones, the mark of a lesson heard as an episode. */
export function headphones(label = 'Listened'): SVGElement {
  const title = svg('title');
  title.textContent = label;
  return svg('svg', { class: 'heard-mark', viewBox: '0 0 16 16', role: 'img', 'aria-label': label },
    title,
    svg('path', { d: 'M3 10V8a5 5 0 0 1 10 0v2', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.6 }),
    svg('rect', { x: 2, y: 9, width: 3, height: 5, rx: 1, fill: 'currentColor' }),
    svg('rect', { x: 11, y: 9, width: 3, height: 5, rx: 1, fill: 'currentColor' }),
  );
}

export interface ListenControlsOptions {
  app: NativeApp;
  course: string;
  lesson: string;
  heard?: Heard;
  done: boolean;
  /** The lesson's lab page, for the Lab link while its lab waits. */
  labHref: string;
}

/** Listen, Add, and (heard, not done) the mark and the Lab link, for a lesson card or a lesson's head. */
export function listenControls(o: ListenControlsOptions): HTMLElement {
  const waiting = !!o.heard && !o.done && !o.heard.dropped;
  return el('span.listen-controls', {},
    o.heard ? headphones(o.done ? 'Listened' : 'Listened, lab waiting') : null,
    waiting ? el('a.btn.btn-small.listen-lab', { href: o.labHref }, 'Lab') : null,
    el('button.btn.btn-small.btn-ghost.listen-play', { type: 'button', onclick: () => o.app.send({ type: 'listen', course: o.course, lesson: o.lesson }) }, 'Listen'),
    el('button.btn.btn-small.btn-ghost.listen-add', {
      type: 'button',
      'aria-label': 'Add to playlist',
      title: 'Add to playlist',
      onclick: (e: Event) => {
        o.app.send({ type: 'enqueue', course: o.course, lesson: o.lesson, at: 'end' });
        (e.currentTarget as HTMLButtonElement).textContent = 'Added';
      },
    }, '+ Playlist'),
  );
}

export interface ListenBarOptions {
  app: NativeApp;
  course: string;
  /** Lessons to queue with Add course, in reading order: written, not heard, not done. */
  toQueue: string[];
  /** Heard lessons of this course whose labs wait, oldest first, each with its lab page. */
  labs: { title: string; href: string }[];
}

/** The course home's line in the app: the labs waiting here, and Add the course to the playlist. */
export function listenBar(o: ListenBarOptions): HTMLElement {
  const n = o.labs.length;
  const parts: Child[] = [];
  if (n) parts.push(el('a.btn.listen-labs', { href: o.labs[0].href }, `${n} ${n === 1 ? 'lab' : 'labs'} waiting`));
  if (o.toQueue.length) {
    parts.push(el('button.btn.btn-ghost.listen-course', {
      type: 'button',
      onclick: (e: Event) => {
        o.app.send({ type: 'enqueueMany', course: o.course, lessons: o.toQueue });
        (e.currentTarget as HTMLButtonElement).textContent = `Added ${o.toQueue.length} to the playlist`;
      },
    }, `Add ${o.toQueue.length} ${o.toQueue.length === 1 ? 'lesson' : 'lessons'} to the playlist`));
  }
  parts.push(el('button.btn.btn-ghost.listen-player', { type: 'button', onclick: () => o.app.send({ type: 'openPlayer' }) }, 'Playlist'));
  return el('div.listen-bar', {}, headphones('Listening'), ...parts);
}
