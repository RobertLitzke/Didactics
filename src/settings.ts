// The settings page every lesson app has: the name on the log, units, the
// radio, moving progress between devices, what is saved for offline, the app
// as one file, and erasing progress. An app says what its own words are and adds any sections it needs.

import { fromDisk, selfContained } from './asset';
import { el, type Child } from './dom';
import { forgetOffline, offlineFiles, saveForOffline, savedCount } from './offline';
import type { Progress, Units } from './progress';
import { applyDone, codeProblem, progressCode, readProgressCode, type CodeLesson } from './progress-code';
import type { View } from './router';
import type { Store } from './store';
import { segmented, toast } from './ui';

export interface SettingsOptions<S extends Progress> {
  store: Store<S>;
  empty: () => S;
  /** The app's short name, as in "That file is not a Clouds save." */
  appName: string;
  /** The name a saved progress file gets, such as "clouds-save.json". */
  saveFile: string;
  /** A units switch, with the field's label, such as "Heights in". */
  units?: { label: string; imperial: string; metric: string };
  /** A radio switch, with a line on what the talks are. */
  radio?: { blurb: string };
  /**
   * The one-file copy of the app (see vite.ts oneFileCopy): its URL and file
   * name, and the bigger copy with every photo inside (vite.ts offlineCopy).
   * The section speaks of photos (or `offline.noun`) only for an app that has
   * them, one with `offline` or `oneFile.offline`; `text` replaces its words.
   */
  oneFile?: { href: string; name: string; offline?: { href: string; name: string }; text?: string };
  /**
   * The Offline section: what to call the course's large files (the build's
   * `offline.json` lists them), such as "photos" or "photos and maps".
   */
  offline?: { noun: string };
  /** More sections, after Progress and before About, such as course-view.ts courseSection. */
  sections?: Child;
  /** More, under About, before the erase button. */
  about?: Child;
  /**
   * The course's lessons, for the progress code (progress-code.ts): a short
   * code that carries which lessons are done to another device. `link` makes
   * the address that opens the code there, such as "<page>#/progress/<code>".
   */
  code?: { lessons: readonly CodeLesson[]; link?: (code: string) => string };
  home?: string;
}

export function settingsView<S extends Progress>(o: SettingsOptions<S>): View {
  const { store } = o;
  return (root, nav) => {
    const save = store.get();
    const name = el('input', { type: 'text', maxLength: 40, value: save.name, placeholder: 'Your name' }) as HTMLInputElement;
    name.addEventListener('change', () => store.update((s) => ({ ...s, name: name.value.trim() })));

    const file = el('input', { type: 'file', accept: 'application/json,.json', hidden: true }) as HTMLInputElement;
    file.addEventListener('change', async () => {
      const f = file.files?.[0];
      if (!f) return;
      toast(store.importText(await f.text()) ? 'Progress loaded.' : `That file is not a ${o.appName} save.`);
      file.value = '';
    });

    const download = () => {
      const blob = new Blob([store.exportText()], { type: 'application/json' });
      const a = el('a', { href: URL.createObjectURL(blob), download: o.saveFile }) as HTMLAnchorElement;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };

    root.append(
      el(
        'div.page.settings',
        {},
        el('h1', {}, 'Settings'),
        el('label.field', {}, el('span', {}, 'Name on the logbook'), name),
        o.units && !save.fixedUnits
          ? el(
              'div.field',
              {},
              el('span', {}, o.units.label),
              segmented<Units>(
                [
                  { value: 'imperial', label: o.units.imperial },
                  { value: 'metric', label: o.units.metric },
                ],
                save.units,
                (units) => store.update((s) => ({ ...s, units })),
              ),
            )
          : null,
        o.radio
          ? [
              el(
                'div.field',
                {},
                el('span', {}, 'Radio talks'),
                segmented(
                  [
                    { value: 1, label: 'On' },
                    { value: 0, label: 'Off' },
                  ] as const,
                  save.talk ? 1 : 0,
                  (on) => store.update((s) => ({ ...s, talk: on === 1 })),
                ),
              ),
              el('p.muted', {}, o.radio.blurb),
              el(
                'button.btn.btn-ghost',
                {
                  type: 'button',
                  onclick: () => {
                    store.update((s) => ({ ...s, talk: true, introSeen: false }));
                    location.hash = `#${o.home ?? '/home'}`;
                  },
                },
                'Hear the opening talk again',
              ),
            ]
          : null,
        el('h2', {}, 'Progress'),
        el('p.muted', {}, o.code
          ? 'Progress lives in this browser. To use the course on another device as well, take this device’s progress code there, or save everything to a file.'
          : 'Progress lives in this browser. Save it to a file to move it to another device.'),
        o.code ? codeSection(store, o.code, () => nav.replace('/settings')) : null,
        el(
          'div.row',
          {},
          el('button.btn', { type: 'button', onclick: download }, 'Save to file'),
          el('button.btn.btn-ghost', { type: 'button', onclick: () => file.click() }, 'Load from file'),
          file,
        ),
        o.offline && !fromDisk ? offlineSection(o.offline) : null,
        o.oneFile ? oneFileSection(o.oneFile, o.offline?.noun ?? (o.oneFile.offline ? 'photos' : undefined)) : null,
        o.sections ?? null,
        o.about ? [el('h2', {}, 'About'), o.about] : null,
        el(
          'button.btn.btn-danger',
          {
            type: 'button',
            onclick: () => {
              if (!confirm('Erase all progress?')) return;
              store.set(o.empty());
              toast('Progress erased.');
            },
          },
          'Erase progress',
        ),
      ),
    );
  };
}

/** Copy text, or select it in `field` for the reader to copy where the clipboard is shut. */
function copy(text: string, field: HTMLInputElement, done: string): void {
  const fallback = () => {
    field.value = text;
    field.select();
    toast('Selected: copy it from the box.');
  };
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(() => toast(done), fallback);
  else fallback();
}

/** Marks done the lessons a code names, and says how many that was. */
export function loadCode<S extends Progress>(store: Store<S>, lessons: readonly CodeLesson[], typed: string): boolean {
  const read = readProgressCode(lessons, typed);
  if (!read.ok) {
    toast(codeProblem(read.why), undefined, 6000);
    return false;
  }
  const before = store.get();
  const fresh = read.done.filter((id) => !before.lessons[id]?.done);
  store.update((s) => applyDone(s, read.done, new Date()));
  toast(fresh.length ? `Marked ${fresh.length} ${fresh.length === 1 ? 'lesson' : 'lessons'} done.` : 'Every lesson in that code was done here already.');
  return true;
}

/**
 * This device's progress code, to copy as it is or as a link, and a box to
 * type another device's code into. A code only adds lessons done.
 */
function codeSection<S extends Progress>(store: Store<S>, c: NonNullable<SettingsOptions<S>['code']>, redraw: () => void): Child {
  const code = progressCode(c.lessons, store.get());
  const shown = el('input.progress-code', { type: 'text', readOnly: true, value: code, 'aria-label': 'This device’s progress code' }) as HTMLInputElement;
  const typed = el('input.progress-code', { type: 'text', placeholder: 'Paste a code', autocapitalize: 'characters', spellcheck: false, 'aria-label': 'Progress code from another device' }) as HTMLInputElement;
  const add = () => {
    if (loadCode(store, c.lessons, typed.value)) redraw();
  };
  typed.addEventListener('keydown', (e) => e.key === 'Enter' && add());
  return el('div.code-box', {},
    el('h3', {}, 'Progress code'),
    code
      ? [
          el('div.row', {}, shown,
            el('button.btn.btn-small', { type: 'button', onclick: () => copy(code, shown, 'Code copied.') }, 'Copy code'),
            c.link ? el('button.btn.btn-small.btn-ghost', { type: 'button', onclick: () => copy(c.link!(code), shown, 'Link copied. Open it on the other device.') }, 'Copy link') : null),
          el('p.muted', {}, 'The code says which lessons are done on this device. Type it into Settings on the other device, or send yourself the link and open it there.'),
        ]
      : el('p.muted', {}, 'No lessons are done on this device yet, so there is no code to take elsewhere.'),
    el('div.row', {}, typed, el('button.btn.btn-small', { type: 'button', onclick: add }, 'Add')),
    el('p.muted', {}, 'Adding a code marks its lessons done here and changes nothing else. Scores and review cards travel only in a saved file.'),
  );
}

/**
 * The page a progress link opens (`#/progress/<code>`): what it would mark
 * done, and a button to do it. Nothing changes until the reader says so.
 */
export function progressLinkView<S extends Progress>(o: { store: Store<S>; lessons: readonly (CodeLesson & { title?: string })[]; appName: string; home?: string }): View {
  return (root, nav) => {
    const home = o.home ?? '/home';
    const read = readProgressCode(o.lessons, nav.params.code ?? '');
    const save = o.store.get();
    const fresh = read.ok ? read.done.filter((id) => !save.lessons[id]?.done) : [];
    const page = el('div.page.progress-link', {}, el('h1', {}, 'Progress from another device'));
    if (!read.ok) page.append(el('p', {}, codeProblem(read.why)), el('a.btn', { href: `#${home}` }, 'Home'));
    else if (!fresh.length) page.append(el('p', {}, `Every lesson this code names is done here already.`), el('a.btn', { href: `#${home}` }, 'Home'));
    else {
      const names = fresh.map((id) => o.lessons.find((l) => l.id === id)?.title ?? id);
      page.append(
        el('p', {}, `This link marks ${fresh.length} ${fresh.length === 1 ? 'lesson' : 'lessons'} of ${o.appName} done on this device. Nothing else changes.`),
        el('ul', {}, names.map((n) => el('li', {}, n))),
        el('div.row', {},
          el('button.btn', { type: 'button', onclick: () => {
            o.store.update((s) => applyDone(s, fresh, new Date()));
            toast(`Marked ${fresh.length} ${fresh.length === 1 ? 'lesson' : 'lessons'} done.`);
            nav.replace(home);
          } }, fresh.length === 1 ? 'Mark it done' : 'Mark them done'),
          el('a.btn.btn-ghost', { href: `#${home}` }, 'Not now')),
      );
    }
    root.append(page);
  };
}

/**
 * How many of the photos are saved on this device, with a button to save the
 * rest (offline.ts saveForOffline) and, once they are, one to let them go.
 * A course on its own precaches them all, and the count fills by itself.
 */
function offlineSection({ noun }: NonNullable<SettingsOptions<Progress>['offline']>): Child {
  if (!('serviceWorker' in navigator) || typeof caches === 'undefined') {
    return [el('h2', {}, 'Offline'), el('p.muted', {}, `This browser cannot keep the ${noun} for use with no connection.`)];
  }
  const line = el('p.muted', {}, `Checking which ${noun} are saved…`);
  const bar = el('progress.offline-bar', { max: 1, value: 0 }) as HTMLProgressElement;
  let stop: AbortController | null = null;
  let files: string[] = [];
  const save = el('button.btn', { type: 'button', hidden: true }, `Save the ${noun} for offline`) as HTMLButtonElement;
  const forget = el('button.btn.btn-ghost', { type: 'button', hidden: true }, 'Remove them from this device') as HTMLButtonElement;
  const row = el('div.row', {}, save, forget);
  const show = (n: number, busy = false) => {
    const total = files.length;
    bar.max = Math.max(total, 1);
    bar.value = Math.min(n, total);
    line.textContent =
      n >= total ? `All ${total} ${noun} are saved on this device. The app works with no connection.`
      : busy ? `Saving: ${n} of ${total} ${noun} so far. Keep the app open.`
      : n ? `${n} of ${total} ${noun} are saved on this device.`
      : `The ${noun} are fetched as you read. Save them all to read with no connection.`;
    save.hidden = n >= total || busy;
    save.disabled = !navigator.onLine;
    forget.hidden = n === 0 || busy;
  };
  const look = async () => {
    try {
      files = await offlineFiles();
      show(await savedCount(files));
    } catch {
      line.textContent = `Which ${noun} are saved could not be checked. Try again when you are online.`;
    }
  };
  save.addEventListener('click', async () => {
    stop = new AbortController();
    show(await savedCount(files), true);
    try {
      await saveForOffline((p) => show(p.saved, p.saved < p.total), stop.signal);
      toast(`The ${noun} are saved on this device.`);
    } catch {
      toast(`Not every file could be saved. Try again when you are online.`);
    }
    await look();
  });
  forget.addEventListener('click', async () => {
    await forgetOffline(files);
    toast(`The ${noun} were removed from this device.`);
    await look();
  });
  // Look once the section is on the page; stop a save in progress when the page is left.
  setTimeout(look, 0);
  new MutationObserver((_, ob) => {
    if (line.isConnected) return;
    stop?.abort();
    ob.disconnect();
  }).observe(document.body, { childList: true, subtree: true });
  return [el('h2', {}, 'Offline'), bar, line, row];
}

function oneFileSection(f: NonNullable<SettingsOptions<Progress>['oneFile']>, noun?: string): Child {
  const apart = 'Its progress is kept apart from the website’s, so use Save to file to carry progress across.';
  const text =
    f.text ??
    (selfContained
      ? `This is the downloaded copy${noun ? ` with all the ${noun} inside` : ''}. It needs no connection at all. ${apart}`
      : fromDisk
        ? noun
          ? `This is the downloaded copy. It works with no connection; the ${noun} come from the website, so they show only when you are online.${f.offline ? ` ${f.offline.name} has the ${noun} inside.` : ''} ${apart}`
          : `This is the downloaded copy. It works with no connection. ${apart}`
        : f.offline
          ? `The app in a single page, to keep on a phone or pass to someone. ${f.name} is small and shows the ${noun} only when you are online; ${f.offline.name} is bigger and has all the ${noun} inside, so it needs no connection at all. Either keeps its progress apart from this one’s.`
          : noun
            ? `Everything but the ${noun} in a single page, to keep on a phone or pass to someone. It works with no connection, and shows the ${noun} whenever you are online. Its progress is kept apart from this one’s.`
            : 'The whole app in a single page, to keep on a phone or pass to someone. It works with no connection. Its progress is kept apart from this one’s.');
  const big = f.offline ? (el('a.btn.btn-ghost', { href: f.offline.href, download: f.offline.name }, `Download ${f.offline.name}`) as HTMLAnchorElement) : null;
  if (big && f.offline) void sizeOf(f.offline.href).then((mb) => mb && (big.textContent = `Download ${f.offline!.name} (${mb})`));
  return [
    el('h2', {}, 'The app as one file'),
    el('p.muted', {}, text),
    el('div.row', {}, el('a.btn.btn-ghost', { href: f.href, download: f.name }, fromDisk && !selfContained ? 'Download the latest copy' : `Download ${f.name}`), big),
  ];
}

/** A file's size as "12.6 MB", or null when it cannot be asked for. */
async function sizeOf(href: string): Promise<string | null> {
  try {
    const res = await fetch(href, { method: 'HEAD' });
    const bytes = Number(res.headers.get('content-length'));
    return res.ok && bytes > 0 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : null;
  } catch {
    return null;
  }
}
