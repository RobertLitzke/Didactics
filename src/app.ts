// A whole course app in one call. Every course built on Didactics boots the
// same way: a store for the save, the top bar and its page menu, a router
// with a home page, the lesson player, Settings, the update banner, the
// course's words loaded with any edits, and the dev overflow strip.
// defineCourse does all of that from what is the course's own (its lessons,
// figures, palette and words) and takes the course's own pages besides, so a
// course's main.ts is one call and its figures, not a page of wiring. Each
// part is still the module that makes it (shell, router, lesson, settings,
// ...), so a course that outgrows this can call them itself.

import { assetFrom, fromDisk } from './asset';
import { courseEdits, lessonPieces, type CourseEdits, type CourseEditsOptions, type CoursePiece, type LessonPiecesOptions } from './course';
import { courseSection } from './course-view';
import { el, type Child } from './dom';
import { fieldGuideView, type PlateDrawing } from './field-guide';
import { encyclopediaView, useEncyclopedia, type EncyclopediaData } from './encyclopedia';
import type { FootnoteSet } from './footnote';
import type { FigureFactory } from './figure';
import { glossaryFromLessons, glossaryView, mergeGlossary, type GlossaryEntry } from './glossary';
import { lessonView, type Lesson, type LessonViewOptions } from './lesson';
import { offlineFiles, retireWhenSaved } from './offline';
import { creditsView, type CreditsViewOptions, type Photo } from './photos';
import { emptyProgress, migrateProgress, passed, type Progress, type Units } from './progress';
import type { Card } from './quiz';
import { recordAnswer } from './review';
import { releaseAbout, releaseSlip, type CourseRelease } from './release';
import { reviewView, type ReviewViewOptions } from './review-view';
import { Router, type View } from './router';
import { useReading } from './reading';
import { progressLinkView, settingsView, type SettingsOptions } from './settings';
import { appShell, versionFoot, type AppShell, type NavLink } from './shell';
import { showSplash, type SplashOptions } from './splash';
import { createStore, type Store } from './store';
import { keepPlace } from './place';
import { effortBadge } from './effort-badge';
import { doneLine, lessonGo, lessonStatus, markToggle, progressLine } from './status';
import { bridgeForks, bridgesHere, type BridgeSite } from './bridges';
import { courseMapButton, courseMapData } from './course-map';
import { nextLesson, treeView, type TreeBranch, type TreeNode } from './tree';
import { nativeApp, type NativeApp } from './native';
import { heardIn, nextInLab, readListening, syncDone, writeListening } from './listening';
import { listenBar, listenControls } from './listen-ui';
import type { UpdateBannerText, UpdateCheck } from './update';

/** The build's commit and time, from lessonApp (didactics/vite); absent in tests. */
declare const __APP_BUILD__: { sha: string; time: string } | undefined;

/** What the menu says after "Check for updates". */
const CHECKED: Record<UpdateCheck, string> = {
  updating: 'New version found, reloading…',
  latest: 'Up to date',
  offline: 'Offline, try again later',
  unavailable: 'Not available in this copy',
};

/** How to make the per-lesson text pieces: the figure modules, and what else goes in a lesson's piece. */
export type LessonPiecesFrom<L extends Lesson> = Omit<LessonPiecesOptions<L>, 'lessons' | 'figures' | 'noun' | 'fileName'> & { fileName?: (lesson: L) => string };

/** A page of the course's own, such as a lab or a field guide. A page that reads the save takes the store from `courseStore`, as main.ts does. */
export interface CoursePage {
  /** Its route, such as "/lab" or "/guide/:tab". */
  path: string;
  view: View;
  /** Its name in the page menu; left out, the page is reached only by links. */
  label?: string;
  /** Shown without the top bar, like a lesson. */
  fullScreen?: boolean;
}

/** How the save is made: given whole, or from these settings. */
export type CourseSave<S extends Progress> =
  | { store: Store<S>; empty: () => S; key?: undefined }
  | {
      store?: undefined;
      /**
       * The localStorage key the save lives under. Default "<id>.save". For a
       * course whose key predates its id (Out of Auto keeps "outofauto.save"),
       * so that readers keep their progress.
       */
      key?: string;
      /** Units a new reader starts in. Default metric. */
      units?: Units;
      /** One unit system only: no switch in Settings. */
      fixedUnits?: boolean;
    };

export interface CourseOptions<L extends Lesson, S extends Progress, C extends Card = Card, P extends Photo = Photo> {
  /**
   * A short lower-case name, such as "levers". It names what the course keeps
   * in the browser ("levers.save", "levers.course", "levers.tree") and its
   * files ("levers-save.json", "levers-course.json", "levers.html").
   */
  id: string;
  /** The wordmark, and the app's name in Settings and the update banner. */
  title: string;
  subtitle?: string;
  /** A logo before the title (shell.ts). */
  mark?: Child;
  /** The element the app fills. Default #app. */
  mount?: HTMLElement;

  lessons: readonly L[];
  /** Each diagram id a lesson names, to its code. */
  figures: Readonly<Record<string, FigureFactory>>;
  /** A paragraph's markup to a node, usually prose with the course's palette. */
  prose: (text: string, notes?: FootnoteSet) => HTMLElement;
  /** The lesson player's other options: hero, intro, noun, countComing. */
  lesson?: Omit<LessonViewOptions<L, S>, 'lessons' | 'figures' | 'store' | 'prose' | 'home'>;
  /** Where a lesson opens, as "/lesson/:id". Default "/lesson". */
  lessonPath?: string;

  /** The save, or how to make it. Default: progress only, in metric. */
  save?: CourseSave<S>;

  /** The home page. Default: the lessons as a tree (with `branches`), each with Start, Continue or Again. */
  home?: View;
  /** Words at the top of the default home page, under the title. */
  welcome?: Child;
  /** A picture across the top of the default home page, with the title and subtitle over it (kit.css `.course-hero`). */
  hero?: () => Child;
  /** Branches of the default home page's lesson tree (tree.ts). */
  branches?: readonly TreeBranch[];
  /**
   * The course's version and stage (release.ts), usually its course.json's
   * `release`. A beta gets a slip on the default home page under the
   * welcome (a home of the course's own puts releaseSlip() in itself), and
   * Settings' About says the version either way.
   */
  release?: CourseRelease;

  /** The course's own pages. */
  pages?: readonly CoursePage[];
  /** The page menu's paths in order, to place the course's pages among the built-in ones. */
  menu?: readonly string[];

  /**
   * The course's own flash cards: a deck, the blurb and a picture for a
   * card. They are met on the review page, a few new ones a day, alongside
   * the lessons' check questions. (Before 0.12 they had a Quiz page of their
   * own; /quiz now opens the review page.)
   */
  quiz?: QuizOptions<C>;
  /**
   * The review page at /review, in the menu as "Review": every check question
   * answered and every quiz card met, on Anki's schedule, with an Anki
   * download (review-view.ts). On by default; false for none.
   */
  review?: false | (Pick<ReviewViewOptions<C, S>, 'blurb' | 'sitting' | 'html' | 'fileName'> & { label?: string });
  /**
   * The field guide at /field-guide, in the menu as "Field guide": the
   * summary of every lesson done, and the figures marked "guide": true,
   * growing as the reader goes, to print or save as a PDF (field-guide.ts).
   * On by default; false for none, as for a course that shows it inside a
   * page of its own (fieldGuideBody).
   */
  fieldGuide?: false | { label?: string; intro?: Child; plates?: Readonly<Record<string, PlateDrawing>> };
  /** A glossary page at /glossary: the lessons' technical footnotes, and `entries` before them. */
  glossary?: { entries?: GlossaryEntry[]; label?: string };
  /**
   * The site's encyclopedia (encyclopedia.ts), at /encyclopedia: `data` is
   * what the build serves as `virtual:didactics/encyclopedia`, `course` this
   * course's folder name. Its pages join the menu before Review, [[links]]
   * in the lessons open its cards, and this course's file goes into
   * Settings' download of the course's words. The course's terms (its
   * technical footnotes, the glossary's `entries` and `terms` here) join it
   * as entries, so a course with no file of its own still has a page.
   */
  encyclopedia?: { data: EncyclopediaData; course: string; label?: string; terms?: GlossaryEntry[] };
  /** A Credits page at /credits, linked from Settings. */
  photos?: CreditsViewOptions<P>;

  /**
   * The course's words, to download, edit and load back in Settings. Either
   * edits already made (with courseEdits, in a module the entry imports
   * first, for a course whose modules copy words out at import), or what to
   * make them from now (kept under "<id>.course").
   */
  text?: CourseEdits | (Omit<CourseEditsOptions, 'key' | 'title'> & { key?: string });
  /**
   * Parts of the words to download on their own (course-view.ts): the pieces
   * themselves, or how to make one per lesson (course.ts lessonPieces) from
   * the modules the figures are written in, `{ modules:
   * import.meta.glob('/src/figures/*.ts', { eager: true }) }`, so each
   * lesson's piece holds its file and the words in its figures' code.
   */
  textPieces?: CoursePiece[] | LessonPiecesFrom<L>;

  /** Settings beyond what defineCourse fills in (units label, more sections). */
  settings?: Partial<Omit<SettingsOptions<S>, 'store' | 'empty'>>;
  /**
   * The live site, ending in /, so the one-file copy opened from disk fetches
   * photos and the poster from it (asset.ts). Settings' one-file link then
   * points there too.
   */
  site?: string;
  /** The one-file copy's name, as lessonApp's `oneFile`. Default "<id>.html"; false for no link. */
  oneFile?: string | false;
  /** The poster shown while the app loads. */
  splash?: SplashOptions;
  /** The new-version banner's words. Default "New version", "A fresh version of <title> is ready." */
  update?: UpdateBannerText;
  /**
   * The course has large files (lessonApp's `precache`, listed in the build's
   * `offline.json`) that Settings' Offline section saves on request: what to
   * call them, such as "photos" or "photos and maps"; `retire` lists caches of
   * an older scheme to delete once every file is saved.
   */
  offline?: { noun: string; retire?: string[] };
  /** The page the app opens on. Default /home. */
  start?: string;
  /**
   * The course is one of several on a site: the menu ends with a link to the
   * site's catalog of courses. `href` is relative to the course's page, "../"
   * when the course sits in a folder under the catalog. The one-file copy,
   * opened from disk, links to the catalog on the live site (`site`).
   */
  catalog?: { href: string; label?: string };
}

/** The course's own flash cards (review-view.ts shows them with the check questions). */
export interface QuizOptions<C extends Card> {
  /** The whole deck; built once, so wrong answers stay the same each time a card comes up. */
  deck: readonly C[];
  /** The paragraph under the review page's heading. */
  blurb?: string;
  /** A picture to show above a card's question, if it has one. */
  media?: (card: C) => Node | null;
  label?: string;
}

export interface Course<S extends Progress> {
  store: Store<S>;
  empty: () => S;
  router: Router;
  shell: AppShell;
  /** The course's words with their edits, when `text` was given. */
  text?: CourseEdits;
  /** A path next to the page, or on the live site when opened from disk. */
  asset: (path: string) => string;
}

const isEdits = (t: object): t is CourseEdits => 'load' in t && 'reset' in t;

/** The save and its store, from the course's settings. */
export function courseStore<S extends Progress>(id: string, save: CourseSave<S> = {}): { store: Store<S>; empty: () => S } {
  if (save.store) return save;
  const empty = () => emptyProgress(save.units ?? 'metric', { fixedUnits: save.fixedUnits }) as S;
  return { store: createStore({ key: save.key ?? `${id}.save`, empty, migrate: (raw) => migrateProgress(raw, empty()) }), empty };
}

/** Settings' About: the release first, then the course's own words. */
function aboutWith(release: CourseRelease | undefined, about: Child | undefined): Child | undefined {
  if (!release) return about;
  return about ? [releaseAbout(release), about] : releaseAbout(release);
}

/** The default home page: the welcome, a button for the lesson that is next, and the lessons as a tree. */
export function courseHome<L extends Lesson, S extends Progress>(o: {
  title: string;
  subtitle?: string;
  welcome?: Child;
  hero?: () => Child;
  release?: CourseRelease;
  lessons: readonly L[];
  branches?: readonly TreeBranch[];
  store: Store<S>;
  lessonPath?: string;
  remember?: string;
  noun?: string;
  /** The site's bridges that join this course (bridges.ts), drawn as forks in the tree: `site` is usually the encyclopedia's data. */
  bridges?: { site: BridgeSite; course: string };
  /** Inside the Android app (native.ts): the course's id, for Listen, the playlist and the lab queue. Null or absent on the web. */
  app?: { native: NativeApp; course: string } | null;
}): View {
  const path = o.lessonPath ?? '/lesson';
  const noun = o.noun ?? 'Lesson';
  // Each bridge forks after its trunk lesson here, or at the trunk's end if that lesson is not on the trunk.
  const forksFor = (save: S) => o.bridges && bridgeForks({
    site: o.bridges.site,
    course: o.bridges.course,
    trunk: o.lessons.filter((l) => !(l as { branch?: string }).branch),
    passed: (id) => passed(save, id),
    remember: o.remember ? `${o.remember}.bridges` : undefined,
  });
  return (root, nav) => {
    const save = o.store.get();
    const forks = forksFor(save);
    // Lessons heard in the Android app; always empty on the web.
    const heard = o.app ? heardIn(readListening(), o.app.course) : new Map<string, never>();
    const started = (l: L) => !l.coming && lessonStatus(save, l) === 'started';
    const next = nextLesson(o.lessons, save);
    const name = (l: L) => `${noun} ${l.code ?? l.n}`;
    /** "Lesson 5", or "Lessons 5, 10 and 13". */
    const afterLine = (ls: readonly L[]) => {
      const codes = ls.map((l) => String(l.code ?? l.n));
      if (codes.length === 1) return name(ls[0]);
      return `${noun}s ${codes.slice(0, -1).join(', ')} and ${codes[codes.length - 1]}`;
    };
    const card = ({ lesson: l, state, missing, wanting }: TreeNode<L>) => {
      const rec = save.lessons[l.id];
      const before = [...missing, ...wanting];
      const status = state === 'done' && rec ? doneLine(rec)
        : state === 'skipped' ? 'Skipped'
        : state === 'coming' ? 'Coming'
        : started(l) ? progressLine(save, l)
        : before.length ? `Better after ${afterLine(before)}`
        : null;
      const standing = l.coming ? 'new' : lessonStatus(save, l);
      return el('div.lesson-card', { className: `lesson-card stand-${standing}${state === 'next' ? ' next' : ''}` },
        el('div', {}, el('h3', {}, l.title), el('p', {}, l.teaches), status ? el('p.score', {}, status) : null),
        state !== 'coming' ? el('div.lesson-actions', {},
          lessonGo(`#${path}/${l.id}`, standing),
          markToggle(save, l.id, o.store.update, () => nav.replace('/home')),
          state === 'done' ? null : effortBadge(save, l),
          o.app && l.parts.length && (l as { audio?: false }).audio !== false
            ? listenControls({ app: o.app.native, course: o.app.course, lesson: l.id, heard: heard.get(l.id), done: !!rec?.done, labHref: `#${path}/${l.id}/lab` })
            : null) : null);
    };
    const title = [el('h1', {}, o.title), o.subtitle ? el('p.subtitle', {}, o.subtitle) : null];
    // With a hero, the title sits over the picture and the welcome is a card over its foot.
    const hero = o.hero ? el('section.course-hero', {}, o.hero(), el('div.course-hero-text', {}, ...title)) : null;
    const page = el('div.page.course-home', { className: hero ? 'page course-home has-hero' : 'page course-home' },
      ...(hero ? [] : title),
      o.welcome ? (hero ? el('div.welcome', {}, o.welcome) : o.welcome) : null,
      releaseSlip(o.release),
      o.app ? listenBar({
        app: o.app.native,
        course: o.app.course,
        toQueue: o.lessons.filter((l) => !l.coming && l.parts.length && (l as { audio?: false }).audio !== false && !heard.has(l.id) && !save.lessons[l.id]?.done).map((l) => l.id),
        labs: [...heard.values()].filter((h) => !h.done && !h.dropped && o.lessons.some((l) => l.id === h.lesson)).map((h) => ({ title: h.title ?? h.lesson, href: `#${path}/${h.lesson}/lab` })),
      }) : null,
      next ? el('a.btn.btn-big', { href: `#${path}/${next.id}` }, `${started(next) ? 'Continue' : 'Start'} ${name(next).toLowerCase()}: ${next.title}`) : null,
      el('h2', {}, `${noun}s`),
      treeView({ lessons: o.lessons, branches: o.branches ?? [], save, card, remember: o.remember, forks: forks && ((l: L) => forks(l.id)), heard: (id) => heard.has(id) }));
    if (hero) root.append(hero);
    root.append(page);
    // The course map in the top bar, read afresh each time it opens.
    const unmap = courseMapButton(page, {
      noun,
      listening: !!o.app,
      data: () => {
        const now = o.store.get();
        return courseMapData({
          lessons: o.lessons,
          branches: o.branches ?? [],
          save: now,
          heard: (id) => heard.has(id),
          bridges: o.bridges && bridgesHere(o.bridges.site, o.bridges.course, (id) => passed(now, id)),
          site: o.bridges?.site,
        });
      },
    });
    const unplace = keepPlace(page, `${o.remember ?? 'course'}.place`);
    return () => {
      unmap();
      unplace();
    };
  };
}

/** Boots the course: makes its store, shell, routes and Settings, and starts the router. */
export function defineCourse<L extends Lesson, S extends Progress = Progress, C extends Card = Card, P extends Photo = Photo>(o: CourseOptions<L, S, C, P>): Course<S> {
  const asset = o.site ? assetFrom(o.site) : (p: string) => p;
  const { store, empty } = courseStore<S>(o.id, o.save);
  const encFile = o.encyclopedia && `encyclopedia/${o.encyclopedia.course}.json`;
  const textOptions = o.text && !isEdits(o.text) && encFile && o.encyclopedia!.data.files[encFile]
    ? { ...o.text, files: { ...o.text.files, [encFile]: o.encyclopedia!.data.files[encFile] } }
    : o.text;
  const text = textOptions && (isEdits(textOptions) ? textOptions : courseEdits({ title: o.title, ...textOptions, key: textOptions.key ?? `${o.id}.course` }));
  const pieces = Array.isArray(o.textPieces)
    ? o.textPieces
    : o.textPieces && lessonPieces({ lessons: o.lessons, figures: o.figures, noun: o.lesson?.noun, fileName: (l) => `${o.id}-${l.id}.json`, ...o.textPieces });

  const lessonPath = o.lessonPath ?? '/lesson';
  // Inside the Android app, the bridge to its player (native.ts); null on the web, where nothing below changes.
  const native = typeof window === 'undefined' ? null : nativeApp({ course: o.id, isDone: (id) => store.get().lessons[id]?.done === true });
  const app = native && { native, course: o.id };
  if (native) {
    // A heard lesson finished (or marked not done) leaves (or rejoins) the lab queue.
    const sync = () => {
      const l = readListening();
      const n = syncDone(l, o.id, (id) => store.get().lessons[id]?.done === true);
      if (n !== l) writeListening(n);
    };
    const { set, update } = store;
    store.set = (s) => {
      set(s);
      sync();
    };
    store.update = (change) => {
      const r = update(change);
      sync();
      return r;
    };
    sync();
  }
  const catalogRoot = o.catalog ? asset(o.catalog.href) : '../';
  const labNext = (l: L) => {
    const n = nextInLab(readListening(), o.id, l.id);
    if (!n) return null;
    const href = n.course === o.id ? `#${lessonPath}/${n.lesson}/lab` : n.href ? `${catalogRoot}${n.href}/lab` : null;
    return href ? { href, title: n.courseTitle && n.course !== o.id ? `${n.title ?? n.lesson} (${n.courseTitle})` : n.title ?? n.lesson } : null;
  };
  // The reader's text size and look, kept for the whole site (reading.ts).
  useReading();
  const siteSettings = o.catalog ? { href: `${asset(o.catalog.href)}#settings`, label: 'Settings for every course' } : undefined;
  const naming = { title: o.title, noun: o.lesson?.noun };
  if (o.splash) showSplash({ key: `${o.id}.splash`, ...o.splash });

  const lessonOptions: LessonViewOptions<L, S> = {
    course: o.title,
    mark: o.mark,
    ...o.lesson,
    lessons: o.lessons,
    branches: o.branches,
    lessonPath,
    figures: o.figures,
    store,
    prose: o.prose,
    // Each check question answered is kept for review.
    answered: o.review === false ? undefined : (l, at, figure, q) => store.update((s) => ({ ...s, review: recordAnswer(s.review, l, at, figure, q, naming) })),
    meta: app ? (l) => (l.audio === false ? null : listenControls({
      app: app.native,
      course: app.course,
      lesson: l.id,
      heard: heardIn(readListening(), app.course).get(l.id),
      done: store.get().lessons[l.id]?.done === true,
      labHref: `#${lessonPath}/${l.id}/lab`,
    })) : undefined,
  };
  const pages: CoursePage[] = [
    { path: '/home', label: 'Home', view: o.home ?? courseHome({ ...o, store, lessonPath, remember: `${o.id}.tree`, noun: o.lesson?.noun, bridges: o.encyclopedia?.data.bridges?.length ? { site: o.encyclopedia.data, course: o.encyclopedia.course } : undefined, app }) },
    { path: `${lessonPath}/:id`, fullScreen: true, view: lessonView(lessonOptions) },
    // The lab page of a lesson heard in the Android app: its figures and check. Nothing on the web links here.
    { path: `${lessonPath}/:id/lab`, fullScreen: true, view: lessonView({ ...lessonOptions, mode: 'lab', labNext }) },
    ...(o.pages ?? []),
  ];
  if (o.fieldGuide !== false) {
    pages.push({
      path: '/field-guide',
      label: o.fieldGuide?.label ?? 'Field guide',
      view: fieldGuideView({ title: o.title, lessons: o.lessons, branches: o.branches, store, prose: o.prose, figures: o.figures, lessonPath, noun: o.lesson?.noun, intro: o.fieldGuide?.intro, plates: o.fieldGuide?.plates }),
    });
  }
  if (o.review !== false) {
    const r = o.review ?? {};
    pages.push({
      path: '/review',
      label: r.label ?? 'Review',
      view: reviewView({ ...r, ...naming, store, lessons: o.lessons, figures: o.figures, deck: o.quiz?.deck, media: o.quiz?.media, blurb: r.blurb, fileName: r.fileName ?? `${o.id}.apkg`, allHref: o.catalog ? `${asset(o.catalog.href)}#review` : undefined }),
    });
    // The quiz's old address, in bookmarks and in a course's menu list.
    pages.push({ path: '/quiz', view: (_root, nav) => nav.replace('/review') });
  }
  if (o.glossary) {
    const entries = mergeGlossary(o.glossary.entries ?? [], glossaryFromLessons(o.lessons));
    const lesson = (id: string) => {
      const l = o.lessons.find((x) => x.id === id);
      return l && { href: `#${lessonPath}/${l.id}`, label: `${o.lesson?.noun ?? 'Lesson'} ${l.code ?? l.n}` };
    };
    pages.push({ path: '/glossary', label: o.glossary.label ?? 'Glossary', view: (root) => { root.append(el('div.page', {}, el('h1', {}, 'Glossary'), glossaryView({ entries, prose: o.prose, lesson }))); } });
  }
  if (o.encyclopedia) {
    const extra = o.encyclopedia.terms ?? [];
    const terms = () => mergeGlossary(o.glossary?.entries ?? [], extra, glossaryFromLessons(o.lessons));
    const enc = useEncyclopedia({ data: o.encyclopedia.data, course: o.encyclopedia.course, prose: (t) => o.prose(t), lessonHref: (id) => `#${lessonPath}/${id}`, terms });
    const view = encyclopediaView({ enc, asset });
    pages.push({ path: '/encyclopedia', label: o.encyclopedia.label ?? 'Encyclopedia', view });
    pages.push({ path: '/encyclopedia/:id', view });
  }
  if (o.photos) pages.push({ path: '/credits', view: creditsView(o.photos) });
  const oneFile = o.oneFile ?? `${o.id}.html`;
  pages.push({
    path: '/settings',
    label: 'Settings',
    view: settingsView({
      appName: o.title,
      saveFile: `${o.id}-save.json`,
      oneFile: oneFile ? { href: asset(oneFile), name: oneFile } : undefined,
      offline: o.offline,
      sections: text ? courseSection({ edits: text, fileName: `${o.id}-course.json`, pieces }) : undefined,
      code: {
        lessons: o.lessons,
        // From the one-file copy on disk, the link points at the live site.
        link: (code) => `${fromDisk && o.site ? o.site : location.href.split('#')[0]}#/progress/${code}`,
      },
      reading: { site: siteSettings },
      ...o.settings,
      about: aboutWith(o.release, o.settings?.about ?? (o.photos ? el('p', {}, el('a', { href: '#/credits' }, 'Credits'), ': who made the photos, and under what licence.') : undefined)),
      store,
      empty,
    }),
  });
  // A progress code as a link from another device (settings.ts).
  pages.push({ path: '/progress/:code', view: progressLinkView({ store, lessons: o.lessons, appName: o.title }) });

  const labelled = pages.filter((p): p is CoursePage & { label: string } => !!p.label);
  // The review page takes the quiz's place in the menu, or goes before Settings in a menu that had none.
  let menu = o.menu && o.review !== false ? [...new Set(o.menu.map((p) => (p === '/quiz' ? '/review' : p)))] : o.menu;
  if (menu && o.review !== false && !menu.includes('/review')) {
    const at = menu.indexOf('/settings');
    menu = at < 0 ? [...menu, '/review'] : [...menu.slice(0, at), '/review', ...menu.slice(at)];
  }
  // The encyclopedia goes before Review, or before Settings.
  if (menu && o.encyclopedia && !menu.includes('/encyclopedia')) {
    const at = [menu.indexOf('/review'), menu.indexOf('/settings')].find((i) => i >= 0) ?? -1;
    menu = at < 0 ? [...menu, '/encyclopedia'] : [...menu.slice(0, at), '/encyclopedia', ...menu.slice(at)];
  }
  // The field guide goes before the encyclopedia, Review or Settings.
  if (menu && o.fieldGuide !== false && !menu.includes('/field-guide')) {
    const at = [menu.indexOf('/encyclopedia'), menu.indexOf('/review'), menu.indexOf('/settings')].find((i) => i >= 0) ?? -1;
    menu = at < 0 ? [...menu, '/field-guide'] : [...menu.slice(0, at), '/field-guide', ...menu.slice(at)];
  }
  const nav: NavLink[] = (menu ? menu.map((path) => labelled.find((p) => p.path === path)).filter((p) => !!p) : labelled)
    .map((p) => ({ path: p.path, label: p.label }));
  // All courses comes second, under the course's own home (Rob, 2026-12-23).
  if (o.catalog) nav.splice(Math.min(1, nav.length), 0, { path: '/catalog', label: o.catalog.label ?? 'All courses', href: asset(o.catalog.href) });
  const live = !!import.meta.env?.PROD && typeof navigator !== 'undefined' && 'serviceWorker' in navigator && location.protocol.startsWith('http');
  const menuFoot = versionFoot({
    version: o.release ? `${o.title} ${o.release.version}${o.release.stage === 'beta' ? ' beta' : ''}` : o.title,
    build: typeof __APP_BUILD__ === 'object' ? __APP_BUILD__ : undefined,
    check: live ? () => import('./update').then((m) => m.checkForUpdates()).then((r) => CHECKED[r]) : undefined,
  });
  const full = pages.filter((p) => p.fullScreen).map((p) => p.path.split('/:')[0] + '/');
  const shell = appShell({
    mount: o.mount ?? document.getElementById('app')!,
    title: o.title,
    subtitle: o.subtitle,
    mark: o.mark,
    nav,
    fullScreen: (path) => full.some((f) => path.startsWith(f)),
    menuFoot,
    reading: { more: siteSettings },
  });
  const router = new Router(shell.outlet, { before: shell.before });
  for (const p of pages) router.add(p.path, p.view);
  router.start(o.start ?? '/home');

  if (import.meta.env?.DEV) void import('./overflow').then((m) => m.watchOverflow());
  // The one-file copy runs straight from disk, where there is no service worker.
  if (live) {
    // Loaded only here: the service worker's register module exists only in the app's build.
    void import('./update').then((m) => m.watchForUpdates(o.update ?? { title: 'New version', text: `A fresh version of ${o.title} is ready.` }));
    const retire = o.offline?.retire;
    if (retire) void offlineFiles().then((files) => retireWhenSaved(files, retire), () => undefined);
  }
  return { store, empty, router, shell, text, asset };
}
