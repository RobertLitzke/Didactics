// The bridge between a course page and the Courses Android app, which shows
// the site in a WebView and plays each lesson as a spoken episode. The app
// injects one object, `coursesNative`, into pages of the site's own origin
// only (androidx.webkit addWebMessageListener); messages both ways are JSON
// strings. On the plain web there is no such object: nativeApp() is null,
// and every caller draws nothing, so the site is unchanged in a browser.
//
// Page to app: hello (on load), listen, enqueue, enqueueMany, openPlayer.
// App to page: status (whether the voice is ready, what is playing) and
// listened (episodes heard, which the page notes in the site's listening
// record, listening.ts).

import { markListened, updateListening, type Heard } from './listening';

/** What a page asks of the app. */
export type PageMessage =
  | { type: 'hello'; course?: string; build?: string }
  | { type: 'listen'; course: string; lesson: string }
  | { type: 'enqueue'; course: string; lesson: string; at: 'end' | 'next' }
  | { type: 'enqueueMany'; course: string; lessons: string[] }
  | { type: 'openPlayer' };

/** What the app tells a page. */
export type AppMessage =
  | { type: 'status'; ready: boolean; playing?: { course: string; lesson: string } | null; queued?: number; minutes?: number }
  | { type: 'listened'; heard: Omit<Heard, 'done' | 'dropped'>[] };

interface Injected {
  postMessage(message: string): void;
  addEventListener?(type: 'message', listener: (e: { data: unknown }) => void): void;
  onmessage?: ((e: { data: unknown }) => void) | null;
}

export interface NativeApp {
  send(message: PageMessage): void;
  /** Hear the app's messages; returns a function that stops. */
  on(listener: (message: AppMessage) => void): () => void;
  /** The app's last status, if it has sent one. */
  status(): Extract<AppMessage, { type: 'status' }> | undefined;
}

let bridge: NativeApp | null | undefined;

/** Read a message from the app, or undefined for anything else. */
export function parseAppMessage(data: unknown): AppMessage | undefined {
  try {
    const m = (typeof data === 'string' ? JSON.parse(data) : data) as Record<string, unknown> | null;
    if (!m || typeof m !== 'object') return undefined;
    if (m.type === 'status' && typeof m.ready === 'boolean') return m as AppMessage;
    if (m.type === 'listened' && Array.isArray(m.heard)) return m as AppMessage;
  } catch {
    // Not JSON: not for us.
  }
  return undefined;
}

/**
 * The app, when this page runs inside it; null on the plain web. The first
 * call starts listening: each `listened` message is noted in the site's
 * listening record, with `isDone` saying which of this course's lessons are
 * finished already (those stay out of the lab queue).
 */
export function nativeApp(o: { course?: string; isDone?: (lesson: string) => boolean } = {}, scope: Record<string, unknown> = globalThis as unknown as Record<string, unknown>): NativeApp | null {
  if (bridge !== undefined) return bridge;
  const injected = scope.coursesNative as Injected | undefined;
  if (!injected || typeof injected.postMessage !== 'function') return (bridge = null);
  const listeners = new Set<(m: AppMessage) => void>();
  let last: Extract<AppMessage, { type: 'status' }> | undefined;
  const receive = (e: { data: unknown }) => {
    const m = parseAppMessage(e.data);
    if (!m) return;
    if (m.type === 'status') last = m;
    if (m.type === 'listened') {
      updateListening((l) => m.heard.reduce((acc, h) => markListened(acc, h, h.course === o.course && !!o.isDone?.(h.lesson)), l));
    }
    for (const f of listeners) f(m);
  };
  if (injected.addEventListener) injected.addEventListener('message', receive);
  else injected.onmessage = receive;
  bridge = {
    send: (message) => injected.postMessage(JSON.stringify(message)),
    on: (f) => {
      listeners.add(f);
      return () => listeners.delete(f);
    },
    status: () => last,
  };
  bridge.send({ type: 'hello', course: o.course });
  return bridge;
}

/** Forget the bridge, for tests. */
export function resetNativeApp(): void {
  bridge = undefined;
}
