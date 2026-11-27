// The effort badge on a lesson's card: "~14 min · 3 labs", or "~6 min left"
// for a lesson left part way (effort.ts works the numbers out). Kept apart
// from effort.ts so that one stays free of the DOM and runs in Node.

import { el } from './dom';
import { effortLine, lessonEffort, type Effort, type EffortLesson } from './effort';
import type { Progress } from './progress';
import { placeKept, type StatusLesson } from './status';

const known = new WeakMap<object, Effort>();

/** A lesson's effort, worked out once for each lesson object. */
export function effortOf(lesson: EffortLesson): Effort {
  let e = known.get(lesson);
  if (!e) known.set(lesson, (e = lessonEffort(lesson)));
  return e;
}

/** The badge for a lesson card, from where the reader left it if they did; nothing for a lesson with no parts. */
export function effortBadge(save: Pick<Progress, 'lessons' | 'resume'>, lesson: StatusLesson & EffortLesson): HTMLElement | null {
  if (!lesson.parts?.length) return null;
  const e = effortOf(lesson);
  const at = placeKept(save, lesson)?.part;
  return el('p.effort', { title: 'Estimated time to read and work the figures, and how many live figures (labs) it has' }, effortLine(e, at));
}
