// What the reader has listened to in the Courses Android app, kept once for
// the whole site (like the reading controls) so every course and the catalog
// see it: each lesson whose episode was heard, when, and whether its lab is
// done since. Listened is not Done: a heard lesson waits in the lab queue
// until its lab (or its lesson page) is finished.
//
// Only the app writes new entries, through the bridge (native.ts), so on the
// plain web the key is never there and none of this shows.
//
// No DOM: storage is passed in, or the page's localStorage.

/** Where it is kept: one key for the whole site. */
export const LISTENING_KEY = 'didactics.listening';

/** A lesson whose episode was heard. */
export interface Heard {
  /** The course's id, as defineCourse names it ("geology", "dirt"). */
  course: string;
  lesson: string;
  /** When the episode ended, as an ISO time. */
  at: string;
  /** For the lab queue, which lists lessons from every course. */
  title?: string;
  courseTitle?: string;
  /** The lesson's address relative to the catalog ("geology/#/lesson/rift"); its lab is this plus "/lab". */
  href?: string;
  /** Minutes the lab takes, and its live figures. */
  labMinutes?: number;
  labs?: number;
  /** Its lab or its lesson was finished since, or it was marked done: out of the lab queue. */
  done?: boolean;
  /** Taken out of the lab queue by hand, without being done. */
  dropped?: boolean;
}

export interface Listening {
  v: 1;
  heard: Heard[];
}

type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'>;

const local = (): Storage | undefined => {
  try {
    return typeof localStorage === 'undefined' ? undefined : localStorage;
  } catch {
    return undefined;
  }
};

const str = (x: unknown): x is string => typeof x === 'string' && x.length > 0;
const num = (x: unknown): number | undefined => (typeof x === 'number' && Number.isFinite(x) && x >= 0 ? x : undefined);

/** Whatever was stored, repaired: entries without a course, lesson or time are dropped, and each lesson is kept once, its latest. */
export function migrateListening(raw: unknown): Listening {
  const out: Listening = { v: 1, heard: [] };
  const list = raw && typeof raw === 'object' && Array.isArray((raw as { heard?: unknown }).heard) ? (raw as { heard: unknown[] }).heard : [];
  const seen = new Map<string, Heard>();
  for (const h of list) {
    if (!h || typeof h !== 'object') continue;
    const r = h as Record<string, unknown>;
    if (!str(r.course) || !str(r.lesson) || !str(r.at) || Number.isNaN(Date.parse(r.at))) continue;
    const e: Heard = { course: r.course, lesson: r.lesson, at: r.at };
    if (str(r.title)) e.title = r.title;
    if (str(r.courseTitle)) e.courseTitle = r.courseTitle;
    if (str(r.href)) e.href = r.href;
    if (num(r.labMinutes) !== undefined) e.labMinutes = num(r.labMinutes);
    if (num(r.labs) !== undefined) e.labs = num(r.labs);
    if (r.done === true) e.done = true;
    if (r.dropped === true) e.dropped = true;
    const k = `${e.course}/${e.lesson}`;
    const was = seen.get(k);
    if (!was || was.at < e.at) seen.set(k, e);
  }
  out.heard = [...seen.values()].sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));
  return out;
}

/** What is kept, or an empty record. */
export function readListening(storage: Storage | undefined = local()): Listening {
  try {
    const text = storage?.getItem(LISTENING_KEY);
    return migrateListening(text ? JSON.parse(text) : null);
  } catch {
    return { v: 1, heard: [] };
  }
}

export function writeListening(l: Listening, storage: Storage | undefined = local()): void {
  try {
    storage?.setItem(LISTENING_KEY, JSON.stringify(l));
  } catch {
    // Storage full or refused: listening state is a convenience, never worth an error.
  }
}

/** Change what is kept, if there is storage; returns the new record. */
export function updateListening(change: (l: Listening) => Listening, storage: Storage | undefined = local()): Listening {
  const next = migrateListening(change(readListening(storage)));
  writeListening(next, storage);
  return next;
}

/**
 * Note an episode heard. A lesson already Done stays out of the lab queue
 * (a refresher); otherwise it goes (back) into it.
 */
export function markListened(l: Listening, h: Omit<Heard, 'done' | 'dropped'>, done = false): Listening {
  const rest = l.heard.filter((x) => !(x.course === h.course && x.lesson === h.lesson));
  return { v: 1, heard: [...rest, { ...h, ...(done ? { done: true } : {}) }] };
}

/** The heard lessons of one course, by lesson id. */
export function heardIn(l: Listening, course: string): Map<string, Heard> {
  return new Map(l.heard.filter((h) => h.course === course).map((h) => [h.lesson, h]));
}

/**
 * Bring one course's entries in line with its save: a heard lesson finished
 * since is done and leaves the lab queue; one marked not done comes back.
 * Returns `l` itself when nothing changed, so a caller can skip writing.
 */
export function syncDone(l: Listening, course: string, isDone: (lesson: string) => boolean): Listening {
  let changed = false;
  const heard = l.heard.map((h) => {
    if (h.course !== course || !!h.done === isDone(h.lesson)) return h;
    changed = true;
    const { done: _d, dropped: _x, ...rest } = h;
    return isDone(h.lesson) ? { ...rest, done: true } : rest;
  });
  return changed ? { v: 1, heard } : l;
}

/** Take a lesson out of the lab queue without marking it done. */
export const dropFromLab = (l: Listening, course: string, lesson: string): Listening =>
  ({ v: 1, heard: l.heard.map((h) => (h.course === course && h.lesson === lesson ? { ...h, dropped: true } : h)) });

/** Forget a course's entries, as its Erase progress does. */
export const forgetCourse = (l: Listening, course: string): Listening => ({ v: 1, heard: l.heard.filter((h) => h.course !== course) });

/** The lab queue: lessons heard and not yet done or dropped, the oldest first. */
export const labQueue = (l: Listening): Heard[] => l.heard.filter((h) => !h.done && !h.dropped);

/** The entry after `course/lesson` in the lab queue (or its first, if that lesson is not in it). */
export function nextInLab(l: Listening, course: string, lesson: string): Heard | undefined {
  const q = labQueue(l).filter((h) => !(h.course === course && h.lesson === lesson));
  const all = labQueue(l);
  const at = all.findIndex((h) => h.course === course && h.lesson === lesson);
  return at < 0 ? q[0] : all.slice(at + 1)[0] ?? q[0];
}
