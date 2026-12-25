# Didactics

Small libraries for building interactive explainers: lessons written as
JSON, made of paragraphs and live figures that show cause and effect, with
tasks that open the next part, a check at the end, and a summary of the
lesson's main points. Alongside the lessons there are footnotes, a glossary, a lesson tree,
spaced-repetition review in Anki's shape (with an Anki export), a
settings page, and a PWA shell and build that work offline and as a single
HTML file.

It is plain TypeScript with no framework. The DOM comes from a small `el()`
helper and drawings are SVG. It ships as source, and the app's own Vite build
compiles it, so there is no build step for the library itself (apart from the
Vite helper, see [Releasing](#releasing)).

It was taken out of
[Clouds: What are they up to?](https://github.com/RobertLitzke/CloudsWhatAreTheyUpTo),
which is the fullest example of a course built on it.

## How it fits together

**Composition, not inheritance.** Each module is a few functions and types.
A course builds its app by calling them and passing in what is its own: its
lessons, its figures, its palette, its store, its words. Nothing in Didactics
is subclassed or overridden, and nothing in it reaches into an app. For
example:

- `lessonView({ lessons, figures, store, prose, hero?, intro? })`
  returns a route view. The figures are a plain `{ name: factory }` map; the
  hero picture and the intro lines are functions the app hands in.
- `createStore({ key, empty, migrate })` knows nothing about the save's
  fields. `progress` supplies the fields every lesson app shares, and the
  app adds its own next to them (`type Save = Progress & { … }` or an
  interface that lists both) and repairs them in its own `migrate`.
- A course's palette wraps `figure`'s `slider` and `lesson`'s `prose` in a
  three-line file of its own, rather than configuring a theme object.
- The stylesheet is themed through CSS custom properties, which the app sets
  after importing it.

Each module can be used without the others above it. `dom`, `rng`, `store`,
`units`, `resume`, `streak`, `blocks`, `asset`, `offline`, `sqlite` and `vite` import
nothing from the rest; `course` only `blocks`; `quiz` only `rng`; `srs` only ts-fsrs; `anki` only `srs` and `sqlite`; `router`, `ui`, `shell`, `draw`, `footnote`,
`splash`, `update` and `overflow` only `dom`. The lesson player (`lesson`) is the one
that brings the most together.

**What belongs to the course, not here:** its interactive diagrams and live
figures, simulation pages (like Clouds' sky lab or seeding game), drawing
code for its subject (Clouds' cloud rendering), its palette and fonts, its
home page, its pictures (the pipeline that fetches and credits them is
here, `picture-tools`), and all of its content. If a piece of
course code turns out to be useful to a second course, move it here as its
own small module with no knowledge of either.

## A new course in one command

```sh
npx -p github:RobertLitzke/Didactics didactics-course new levers --title Levers
cd levers && npm install && npm run dev
```

That writes a course that installs, tests, builds and deploys as it stands:
package.json pinned to the Didactics commit it came from (`--didactics
<npm spec>` to choose), tsconfig, the Vite and Vitest configs, index.html,
placeholder icons, a GitHub Pages workflow, a content test, and one lesson
with one live figure, a placeholder diagram and a check. Its `src/main.ts` is
a single `defineCourse` call (below). Options: `--subtitle`, `--port`
(default 5430). A file already in the folder is left as it is.

## Using it in a course

Add it as a git dependency pinned to a commit on main (or to a release tag,
`#v0.1.0`, where one has been pushed):

```jsonc
// package.json
{
  "type": "module",
  "dependencies": { "didactics": "github:RobertLitzke/Didactics#<commit sha>" },
  "devDependencies": { "@types/node": "^20.19.43", "typescript": "^5.7.2", "vite": "^6.0.5",
                       "vite-plugin-pwa": "^1.0.0", "vite-plugin-singlefile": "^2.3.0",
                       "vitest": "^3.0.0", "happy-dom": "^20.14.6" },
  "scripts": { "dev": "vite", "build": "tsc --noEmit && vite build", "test": "vitest run" }
}
```

npm records the exact commit in package-lock.json, so `npm ci` (locally, in
GitHub Actions, anywhere) installs the same code until the pin in
package.json is changed. The repository is public, so no token is needed.
Everything ends up inlined in the app's build, so the one-file and offline
copies need nothing from this repository at run time.

Import each module by name: `import { el } from 'didactics/dom'`. The
`exports` map in package.json is the public interface; anything not listed
there is internal.

Because the library is TypeScript source, two settings in the course repo
let its tools compile it:

```ts
// vitest.config.ts
import { defineConfig } from 'vitest/config';
export default defineConfig({
  test: { environment: 'node', include: ['test/**/*.test.ts'], server: { deps: { inline: ['didactics'] } } },
});
```

```jsonc
// tsconfig.json: "moduleResolution": "bundler", "allowImportingTsExtensions": true,
// "verbatimModuleSyntax": true, "types": ["node", "vite/client", "vite-plugin-pwa/client"]
// (Clouds' tsconfig.json is a working copy.)
```

`lessonApp()` (below) already tells Vite's dev server not to pre-bundle it.
Declare the version constant the build defines, in `src/env.d.ts`:

```ts
declare const __APP_VERSION__: string;
```

While working on Didactics and a course at once, `npm link` (or
`npm install ../Didactics`) points the course at a local checkout; put the
pin back before committing.

## Modules

| Module | What it gives you |
| --- | --- |
| **Foundations** | |
| `dom` | `el('div.card', props, ...children)` and `svg(tag, attrs, ...children)` |
| `rng` | `makeRng(seed)` (mulberry32), `shuffle(items, rng)` |
| `store` | `createStore({ key, empty, migrate })`, localStorage with repair, export and import |
| `units` | `Units`, `height(m, units)`, `length(m, units)` (cm to km, in to mi), `feet`, `deg`, `temp` |
| `router` | `new Router(outlet, hooks).add('/x/:id', view).start('/home')`, hash routes, views return a teardown |
| **Shell** | |
| `app` | `defineCourse({ id, title, lessons, figures, prose, ... })`: the whole app in one call (store, top bar and menu, home, lesson player, quiz, glossary, Credits, Settings with the course text, update banner), with the course's own pages, and on a site of several courses a menu link to the catalog (`catalog`); also `courseHome`, `courseStore` |
| `scaffold` | Node only: `scaffold(options)`, the files of a new course, which `didactics-course new` writes; `courseId`, `squarePng` |
| `shell` | `appShell({ mount, title, subtitle?, mark?, nav, fullScreen? })`: the top bar with the wordmark and the dropdown page menu, with `menuFoot` under its pages; also `topBar`, `pageMenu`, `versionFoot` (the release, the build and a Check for updates button) |
| `ui` | `page()`, `toast()`, `segmented()`, `sheet()` (a card over the page), `freshSeed()` |
| `reading` | The reader's text size and look (Course, Paper, Night) for every course on a site: `readingButton`, `readingControls`, `readingSection`, `useReading`, `readReading`, `saveReading`, `applyReading`; `READING_BOOT` and `readingBoot()` in didactics/vite set them before the first paint (see Reading, under Layout and theme) |
| `settings` | `settingsView({ store, empty, appName, saveFile, units?, offline?, oneFile?, sections?, about? })`; `offline: { noun }` shows how many of the course's large files (the build's `offline.json`) are saved on the device, with a button to save the rest (and one to let them go), `oneFile.offline` offers the copy with photos inside |
| `update` | `watchForUpdates({ title, text, icon?, beforeReload? })`, gets a new deploy into the installed app, with a "new version" banner; `checkForUpdates()` looks now and applies what it finds; `icon` defaults to `UPDATE_ICON` from `update-icon` (circling arrows on a navy tile) |
| `splash` | `showSplash({ src, alt })`, a poster as the loading screen, once a session per course and not over a link into a lesson |
| `asset` | `assetFrom(siteUrl)`, `fromDisk` (lets the one-file copy fetch photos from the live site), `selfContained` (the offline copy, photos inlined) |
| `offline` | What a course keeps for use with no connection: `offlineFiles()` (the build's `offline.json`), `savedCount(files)`, `savedPaths(folder)`, `saveForOffline(onProgress, signal?)` (fetches the list into the `course-files` cache), `forgetOffline(files)`, `retireWhenSaved(files, oldCaches)`; `COURSE_FILES_CACHE`, `OFFLINE_LIST` |
| `overflow` | Dev only: flags anything wider than the screen |
| `vite` | `lessonApp({...})`, the whole Vite config (single-file build, one-file copy, offline copy, PWA, the code's words as `virtual:didactics/code-text`; `precache` lists the course's large files, precached by a course on its own and written to `offline.json` for Settings' Save button; `inSite` for a course in a folder of a site with one service worker, which leaves them to that button); also its parts `oneFileCopy`, `offlineCopy`, `offlineList`, `courseFilesRoute` (the site worker's cache-as-fetched route for `photos/`, `maps/` and `data/`), `inlineFavicon`, `codeTextModule`, `globRegExp` |
| `styles/kit.css` | All the styles, themed through CSS custom properties: the shell, lessons, figures, review, the course's own home page (hero, letter, lesson board, reference card) and photos with their credit |
| `styles/plain-type.css` | The plain skin, for a course whose display face is a text face: headings keep their case, labels in the body face. Import after kit.css |
| `kit` | `courseKit(COL)`: a course's `slider` and `prose` coloured by its palette's keys, and `tint(hex, alpha)` |
| **Lessons** | |
| `progress` | The shared save fields (`Progress`): lessons done, best scores, units, review, and lessons left part way. Also `emptyProgress`, `migrateProgress`, `finishLesson`, `markDone`, `markNotDone`, `skipLesson`, `passed`, `moveLesson` |
| `streak` | Days in a row with a lesson finished, for a home page or a site's front page: `streak(days, today?)`, `finishDays(save.lessons)`, `localDay(date)`, `dayBefore(day)` |
| `progress-code` | A short code for which lessons are done, to carry to another device: `progressCode`, `readProgressCode`, `applyDone`, `cleanCode`, `codeProblem` |
| `blocks` | The typed blocks of a lesson's JSON (`text`, `key_ideas`, `interactive_diagram`, `diagram`, `quiz`), `isDiagram`, `lessonShapeProblems`; the reference file's (`RefBlock`, `RefSection`, `referenceShapeProblems`) |
| `lesson` | The lesson JSON types, `prose(text, palette, notes?)`, `lessonView(options)` (the lesson player and its summary), `lessonTexts()`, `lessonProblems()` for content tests, `diagramType(factory)` |
| `course` | The whole course as one JSON file: `courseFiles`, `exportCourse`, `readCourse`, `injectCourse`, `courseEdits`, `pieceOf`, `upgradeLesson`, `upgradeReference`, `formatJson` (keeps a file's layout); the command line `didactics-course` |
| `course-view` | `courseSection({ edits, fileName, pieces? })`, the Settings section to download (all, or one piece such as a lesson), load and reset the course's text; `pieceFileName` |
| `code-text` | The words a course writes in its code, as the course file's `"code"` table: `isProse`, `templateParts`, `codeTextProblems`, `liveCodeText` (shows edited words in the running page) |
| `code-scan` | Node only, with the course's `typescript`: `scanCode`, `codeTable`, `readSources`, `rewriteCode` (writes edited strings back into a source file) |
| `figure` | What a figure is: `figure(goals, build, { options? })`, `quiz(build)`, `frame` (around an SVG, or `frame({ drawing })` around a canvas, video or photo), `canvasFrame`, `slider` (linear, `steps`, or `scale: 'log'`), `dial` (a dot round a ring, for directions and other values that come back round), `pills` (a row of pills, one picked, for a choice among a few named things), `player` (a Play button for a time slider), `animate`, `standaloneFigure` (a figure outside a lesson, for a reference page, a gallery or a test), `testContext`, `figureReady`, guess-first helpers (`guessFirst`, `lock`, `choices` with `mark`, `lockIn`, `placeable`, `verdict`, `showVerdict`, `tellCard`), `startRng` for a flash card's readings |
| `charts` | Figures drawn from a lesson's JSON alone, no course code: `charts({ palette?, asset? })` gives `timeline`, `tree`, `scale` (a scale comparison, linear or log, in the reader's units) and `plate` (an image with labels in its margins); `CHART_IDS`, `wrap` |
| `live-charts` | Live figures from a lesson's JSON alone: `liveCharts({ palette?, asset?, photos? })` gives `hotspots`, `compare`, `timeline-live`, `scale-guess`, `groups`, `id-key` (either-or, or entered anywhere), `clue-board`, `loop`, `regroup` and the quiz `id-drill`; `LIVE_CHART_IDS` |
| `maps` | Real places under a figure: `loadRelief` (a grid of heights from a Terrarium PNG and its JSON), `mapView` (canvas plus an SVG for labels), `paintRelief` (sun, exaggeration, water level, a colour per cell), `lakeMask` (lakes from a point on each), `hillshade`, `profile`, `outcrops` (tilted layers meeting the ground), `mapLabels`, `mapLines`, `mapAreas`, `scaleBar`, `mapKey`; `maps({ palette, asset })` gives the `map` chart and the live `map-live` (`liveMapOptionsProblems`) |
| `globe` | Any round body seen from any side: places as unit vectors (`xyz`, `lonLat`, `slerp`, `arc`, `circle`, Euler-pole rotations), an orthographic view (`globeView`, `viewFrom`, `project`, `unproject`), shapes cut at the limb (`clipRing`, `capPolygon`, `clipLine`), `GlobePainter` (disc, rings, caps, lines, graticule, `night` from a sun direction, `raster` to wrap a relief or a picture on it, dots, labels, arrows, `cutOpen` an octant to show the shells inside), and `dragGlobe` to turn it by hand and move handles on it |
| `cutaway` | The Earth cut along a line, from what is known at the surface: `section(a, b, { relief, boundaries, dipAt })` reads heights along the great circle, continental or ocean crust, sea-floor age from depth and plate thickness from age, and sends a slab down under the higher side at each trench, with the volcanoes over 100 km of slab; `drawSection` draws it true to scale at plate scale or as a slice down to the centre |
| `sheet` | The ground under charts and maps: `ground(drawing)` lays it with its grain, `deep(color)` darkens a color until words in it read, `SHEET` and `SHEET_2` are its two colors |
| `draw` | SVG pieces: `still`, `label`/`small`/`note`/`heading`, `line`, `polyline`, `arrow`, `wavy`, `curve`, `hexagon`, `redraw` |
| `check` | `check((ctx, options, rng) => steps)`, the figure that ends a lesson: one run of questions (each a picture, a question, choices, an answer and a why) under one count and one score; at the end, the questions missed with their answers and Try again (a fresh set, whose score replaces the first) |
| `resume` | Lessons left part way: `LessonResume`, `lessonSignature`, `resumeFor`, `migrateResume`. `lessonView` uses it by itself |
| `footnote` | Footnotes that open in a popup, or sit in the margin on a wide screen: `footnoteSet`, `footnoteMarker`, `openFootnote`, `closeFootnote`, `sideNotes`, `footnoteLegend`, `footnoteProblems` |
| `bridges` | Short courses that join two courses on a site, drawn in each one's lesson tree after the lesson where it is approachable, with a hint of how ready the reader is here and in the other course: `bridgesHere`, `bridgeFork`, `sideHint`, `savedPassed`, `bridgeProblems` |
| `encyclopedia` | A site-wide encyclopedia of ideas, people, places and things, with a page per course (its one-page glossary): `useEncyclopedia`, `encyclopediaView`, `entryLink` (the `[[words]]` link in lesson text), `readEntries`, `entryIndex`, `encyclopediaProblems`, `entryLinkProblems`; the build serves the data (`vite` `encyclopediaModule`, `readEncyclopedia`) |
| `field-guide` | The course's field guide at /field-guide (on in `defineCourse` by default): the summary of every lesson done, grouped by trunk and branch, with the figures marked `"guide": true`, printable; `fieldGuideView`, `fieldGuideBody` (inside a page of the course's own), `guideGroups`, `guideFigures`, `inGuide` |
| `glossary` | `glossaryFromLessons`, `glossaryFromFile`, `mergeGlossary`, `glossaryView({ entries, prose, lesson? })` (search, letter index, A to Z), `glossaryProblems` |
| `reference` | `referenceView({ sections, store, prose, figures, lessons?, blocks?, glossary? })`, a reference page of sections tied to lessons (text, terms, tables, steps, live figures, the glossary, and the course's own block types); `referenceProblems` |
| `photos` | The credit half of a photo library: `LICENSES`, the `Photo` fields every photo needs (a course extends it), `credit(photo)`, `photoFigure(photo, src, { alt?, mirrored?, aspect?, position? })` (the picture over its credit, styled by kit.css), `stillPhoto({ find, src })` (the figure a lesson names a photo in by id), `creditsView({ photos, name?, intro?, after? })`, `photoProblems`. A photo is one kind of picture: the record carries `kind` and `changes` (didactics/pictures) and the credit says both |
| `pictures` | The picture record with no DOM, read by the app and the Node tools alike: `LICENSES`, `licenceFrom` (every spelling the sources use), `KINDS` (photo, painting, illustration, diagram, map, silhouette, reconstruction, scan) and the credit word for each, `CHANGES`, `Picture`, `pictureProblems`, `migratePicture`, `commonsTitle`, `paleoartFlags` |
| `picture-sources` | Node: where pictures come from, each read for its file, page, author and licence at download time, most with a search: `commons`, `phylopic`, `inaturalist`, `bhl`, `smithsonian`, `direct` (any other URL), `sourceOf(pick)`, `politeFetch`, Commons' category and template readers |
| `picture-tools` | Node: the pipeline, also `bin/didactics-pictures.mjs`: `fetchPictures`, `findCandidates` (a contact sheet), `fetchPaleoart`, `checkPictures`, `migrateFile` |
| `gallery` | `galleryPage({ figures, lessons, save })`, every figure on one page with its lesson caption, `data-ready` once all are drawn |
| `frozen` | Imported first on a gallery page, `?frozen` seeds `Math.random` and fakes the clock, for screenshot diffs; `freezeClock()` |
| `release` | A course's version and stage (beta or released): `releaseSlip` for a course home (nothing once released), `releaseAbout` for Settings, `releaseProblems` to check a course.json's `release`, `BETA_TEXT`, `CourseRelease`; `defineCourse({ release })` uses both |
| `tree` | The home page's lesson tree: `treeView`, `treeStates`, `nextLesson`, `onward`, `lessonCodes`, `treeProblems`, `TreeLesson`, `TreeBranch`, and branch kinds: `BRANCH_KINDS`, `branchGlyph`, `branchKindProblems` |
| `effort` | A lesson's estimated minutes per part and its count of labs (live figures), from its JSON: `lessonEffort`, `minutesFrom`, `effortLine` ("~14 min · 3 labs", "~6 min left"); runs in Node |
| `effort-badge` | `effortBadge(save, lesson)`, that line as a badge on a lesson card, from where the reader left it |
| `status` | Where the reader stands with a lesson: `lessonStatus` (`'new'`, `'started'`, `'done'`), `placeKept`, `progressLine` ("In progress: part 2 of 5"), `lessonGo(href, status)`, the Start / Continue / Again button in its own colour and mark, `markToggle` (Mark done / Mark not done) and `doneLine` |
| `place` | `keepPlace(root, key)`: a page of lessons comes back scrolled where it was left, after a lesson, Back or a reload; `restorePlace` |
| **Practice** | |
| `srs` | Spaced repetition in Anki's shape, pure functions over plain data: a `Collection` of `Deck`s, `Note`s (basic or multiple choice), `Card`s (new, learning, review, relearning; due, interval, ease, reps, lapses, FSRS stability and difficulty) and a `ReviewLog`. Schedulers `fsrs()` (via ts-fsrs, the default) and `sm2()` (Anki's classic); `answer`, `preview`, `studyQueue` (due first, new ones woven through, daily limits), `nextCard`, `reviewAhead`, `dayCounts`, `waitingNow` (for a badge: a learning card counts once it is due, not 20 minutes early), `totals`, `suspend`, `bury`, `forget`, `addNote`, `removeNote`, `migrateCollection`, `fromLeitner`, `formatGap` |
| `anki` | `toApkg(collection, { media?, html?, sourceLabel? })`: the collection as an Anki package, schedules and review log included, notes matched again on a later import by guid |
| `sqlite` | `sqliteFile(tables, indexes)`: a small writer of SQLite database files (what an .apkg holds), with no WebAssembly |
| `review` | What a course keeps for review: `recordAnswer` (a check question answered in a lesson), `fillFromLessons` (checks of lessons finished before), `syncDeck` (the course's quiz deck, a few new cards a day; places from the old Leitner quiz kept), `stepFor` (a check question made again, picture and all), `fillFigureCards` and `figureFor` (live figures as flash cards), `figureCardProblems` |
| `review-all` | `allCoursesReview({ courses: [{ key, title, save, href, icon?, theme? }] })`, every course's cards in one sitting, each in its colours, answers written back to each save, one .apkg of all; style with `didactics/styles/review-all.css` |
| `review-view` | `reviewView({ store, title, lessons, figures, deck?, media?, blurb? })`, the review page: today's counts, decks, sittings with Anki's four buttons, options, and the .apkg download |
| `quiz` | The flash-card shape (`Card`, `conceptCard` for hand-written cards) a course's deck is written in |
| **The Android app** | |
| `episode` | A lesson as a spoken episode, from its JSON and `audio` tags: `episode(lesson, { course, courseTitle, asides?, lexicon? })`, `speechText` (markup, units, ranges and respellings to plain words), `hasEpisode`, `SPOKEN_WPM`; runs in Node, for the site build |
| `listening` | The site-wide record of episodes heard and the lab queue: `readListening`, `updateListening`, `markListened`, `heardIn`, `syncDone`, `labQueue`, `nextInLab`, `dropFromLab`, `forgetCourse`, `LISTENING_KEY` |
| `native` | The bridge to the app: `nativeApp()` (null on the plain web), its `send`, `on` and `status`; `parseAppMessage`, the `PageMessage` and `AppMessage` types |
| `listen-ui` | What a course page draws inside the app only: `listenControls` (Listen, + Playlist, the headphones mark and Lab), `listenBar` for the course home, `headphones` |

Each source file opens with a comment saying what it is for, and each export
has a doc comment.

## A new course, step by step

`didactics-course new` (above) writes all of this; this section says what
each piece is. The example is a made-up topic, "Levers". Start with the
package.json, tsconfig, vitest config and env.d.ts above.

### vite.config.ts

```ts
import { defineConfig } from 'vite';
import { lessonApp } from 'didactics/vite';
import pkg from './package.json';

export default defineConfig(lessonApp({
  root: __dirname,
  version: pkg.version,
  port: 5430,                       // one block of ten ports per project
  oneFile: 'levers.html',
  precache: ['poster.webp', 'photos/*.webp'], // optional: downloaded when the service worker installs
  offlineFile: 'levers-offline.html', // optional: one-file copy with every precache file inlined
  manifest: { name: 'Levers', short_name: 'Levers', description: '…', theme_color: '#1b172f' },
}));
```

`public/icons/icon-192.png`, `icon-512.png` and `icon-512-maskable.png` must
exist. If `public/icons/icon.svg` exists and index.html links it as the
favicon (`href="./icons/icon.svg"`), the build inlines it, so the one-file
copy has a tab icon too. Clouds makes all of them with `tools/icons.mjs`.
More icons for the manifest go in `manifest.icons`, listed after those three,
such as `[{ src: 'icons/icon.svg', sizes: 'any', type: 'image/svg+xml' }]`.

### The save

```ts
// src/save.ts
import { emptyProgress, migrateProgress, type Progress } from 'didactics/progress';
export type SaveData = Progress;                 // or `interface SaveData extends Progress { … }`
export const emptySave = (): SaveData => emptyProgress('metric');
export const migrate = (raw: unknown): SaveData => migrateProgress(raw, emptySave());

// src/store.ts
import { createStore } from 'didactics/store';
export const store = createStore({ key: 'levers.save', empty: emptySave, migrate });
```

A course with one unit system makes its save with `emptyProgress('metric',
{ fixedUnits: true })`: its `units` then stay as given whatever was stored,
and Settings shows no units switch. Fields the empty save does not have are
dropped by `migrateProgress`, such as the radio talks' `talk`, `introSeen`
and `heard` that saves kept before 0.36.

If you add your own fields, repair them in `migrate` after
`migrateProgress` runs. Clouds' `src/core/save.ts` shows how. Rename a lesson
with `moveLesson(save, 'old-id', 'new-id')` so readers keep their progress.

A course made with `defineCourse` needs none of this: it keeps `<id>.save`
and `<id>.course`. A course whose keys predate its id passes them (`save: {
key: 'outofauto.save' }`, `text: { key: 'out-of-auto.course' }`), because
changing a key loses everyone's progress. Fields from before 0.22.0 that are
no longer kept (`journal`, the old quiz's `quiz`) are read for what they can
still feed and then dropped.

### A palette and the figure kit

Each topic picks a few colours that always mean the same thing in every
figure and in the text, like Clouds' orange for rising air.

```ts
// src/figures/kit.ts
import { courseKit } from 'didactics/kit';
export * from 'didactics/figure';
export const COL = { ink: '#2a2547', soft: '#6a5c80', paper: '#fffaf0', effort: '#e0663f', load: '#3a7bd5', pivot: '#0e7a8f' } as const;
export type ColorKey = keyof typeof COL;
export const { slider, dial, pills, prose, tint } = courseKit(COL);
```

`slider` is Didactics' slider with its colour named by a palette key
(`slider('Load', 0, 10, 1, 4, (v) => `${v} kg`, set, 'load')`, or the
options form `slider({ label, min, max, value, color: 'load', … })`),
`dial` is the same for a dial (below), `prose` colours `[[words|key]]` from
the palette, and `tint('#e0663f', 0.3)` is the colour with an alpha.

### A figure

A live figure lists the goals a lesson can set it. When the reader meets
the goal, it calls `t.done()`. It must show cause and effect: moving a
slider should change something the reader can predict, not just make a
drawing bigger.

```ts
// src/figures/lever.ts
import { svg } from 'didactics/dom';
import { line, label, redraw } from 'didactics/draw';
import { COL, figure, frame, slider } from './kit';

export const leverFigure = figure(['balance'], (_ctx, t) => {
  const f = frame(400, 200, 2);                // drawing 400×200, a two-line readout
  const g = svg('g');
  f.svg.append(g);
  let pivot = 200;
  const paint = () => {
    const tilt = (pivot - 200) / 10;           // load 1 kg at the left end, 1 kg at the right
    redraw(g, line(40, 120 + tilt, 360, 120 - tilt, COL.ink, 4), label(pivot, 160, '▲', { anchor: 'middle' }));
    f.readout.textContent = Math.abs(tilt) < 0.5 ? 'Balanced: equal turning on each side.' : 'The longer side wins.';
    if (Math.abs(tilt) < 0.5 && t.goal === 'balance') t.done();
  };
  f.controls.append(slider('Pivot', 60, 340, 1, 120, (v) => `${v}`, (v) => { pivot = v; paint(); }, 'pivot').node);
  paint();
  return f.node;
});
```

A **still** is a plain function that returns `{ node }`, built with
`still(w, h)` from `draw`. A **quiz** figure is `quiz((ctx, t) => …)`. It
reports the reader's score with `ctx.score(right, of)` and calls `t.done()`
once it has been answered. The lesson's check is a quiz figure, and usually
one made with `check`: give it a function that turns the block's options
(and a seeded `rng`, for shuffles and deals) into steps, and it asks them one
at a time, explains each answer, keeps the answers for a reader who leaves,
and reports one score. Put every kind of question (photos, diagrams, plain
questions) into that one check, so the lesson ends in one thing, not several:

```ts
export const checkFigure = check((ctx, options, rng) => shuffle(options!.items as Q[], rng).map((q) => ({
  picture: () => drawing(q), ask: q.question, choices: q.options, answer: q.answer, why: q.why,
})));
```

A figure that draws on a canvas, a video or a photo uses `frame({ drawing,
lines })` (or `canvasFrame(w, h, lines)`), which puts the same text box and
controls under it. A slider can walk set values (`slider('Shutter', { steps:
[1/250, 1/500], value, show, onInput })`) or run on a log scale (`{ min: 24,
max: 2000, scale: 'log', ... }`). A value that comes back round on itself,
a compass bearing, a direction round an orbit or a month of the year, takes
a **dial** instead: a dot the reader drags round a ring, with the value
beside it (`dial('Sun from', { value: 345, show, onInput, labels: 'compass',
color: 'young' })`). It runs from `min` (default 0) round to `max` (default
360, the same place as `min`), with `labels` (`'compass'` or a list such as
`['Jan', 'Apr', 'Jul', 'Oct']`) spaced evenly round it; `start` (degrees
clockwise from the top, where `min` sits) and `clockwise: false` match it to
a drawing that measures angles anticlockwise from the right. A dial is a
`Slider`, with a range input underneath that takes the arrow keys (which
step on round past the top) and the screen reader, so `lock`, `guessFirst`,
`player` and kept positions treat it as one. A quantity that does not come
round again (a sun height, a tilt, a wave angle off the shore) stays a
slider. A choice among a few named things with no order between them (a
seamount or an island arc, retrigger or legato, a bulkhead built or not)
takes **pills**: `pills('On the plate', { options: ['Seafloor and chert',
'Seamount', 'Island arc'], value: 0, onInput, color: 'rose' })`, a row of
pills with one picked, whose value is the index. A screen reader hears a
radio group; Tab reaches the picked pill and the arrow keys move the pick.
It is a `Slider` too, with a hidden range input holding the index, so
`lock`, `guessFirst` and kept positions work, and a slider it replaces
keeps its readers' saved places. Values in order (sizes, grades, a week)
stay a slider. A figure whose options name things (a
photo, a subject) gives them a check, `figure<{ photo: string }>(goals,
build, { options: (o) => problems })`, and `lessonProblems` runs it on every
block. A figure that paints only once something loads calls
`t.waitFor(promise)`; its `ready` (and `standaloneFigure(...).ready`) settles
when that has, so a test, a screenshot or the gallery can wait for it.

Use `animate(node, ctx, dt => …)` for motion. It runs only while the figure
is on screen and stops when the lesson closes. For a time lapse, give a time
slider a Play button: `player(slider, ctx, { seconds?, onEnd? })` walks the
slider to its end through its own `onInput` (so the figure redraws as if a
hand moved it), pauses when the reader takes the slider, offers "Play again"
at the end, and stays locked while a guess first locks the slider. Put its
`node` before the slider in `f.controls`. Guess-first figures use
`guessFirst(t, f, { ask, options, answer, sliders, after })`: the sliders
stay locked until a pick is locked in, the pick then stands out as "Your
guess", and once the answer is known (`reveal: 'lock'`, the default, or
`'done'` when the controls are there to find it) the pick turns green with a
tick or red with a cross and the right option is ringed, with a verdict line
under them. Give `why`, one line per option on why it is right or wrong in
the lesson's terms and naming the option, and the verdict explains the pick and, for a wrong pick,
the answer; without it a wrong guess only names the answer. Hand-built guesses use the same pieces: `choices([...])` and its
`mark(answer, why?)`, `lockIn('Lock it in', …)`, `lock(sliders, on)`, and
`verdict(right, text)` / `showVerdict(t, where, right, text)` for a guess put
on the drawing with `placeable`. See Clouds' `heaps.ts` parcel figure.

A figure can also be a flash card: `figure(goals, build, { card: { front,
back, goal? } })`. Once its lesson is done it joins the Review page, where it
is built afresh with `t.card` set: it draws its starting readings from
`startRng(t)` (with rng.ts `between`, `oneOf`, `jitter`), so the answer
cannot be learned by heart, asks its guess again (a kept guess is not put
back), and passes its verdict on (`guessFirst` does this; a hand-built guess
calls `tellCard(t, pick.mark(answer))`). A lesson shows the readings its text
describes; only cards jitter. `figureCardProblems(lessons, figures, save)` in
`didactics/review` builds each card from a few seeds for a course's tests.

The box around a figure is laid out by `kit.css`: the drawing, then the
controls, then the readout and the caption. Two things follow for an author.
Put Play right beside the slider it runs in the `controls` list (`player()`
joins the two into one row), and keep the drawing plus its controls under
about 700px on a 390px wide phone, so the reader sees what a slider does.
A taller figure pins its drawing to the top while the controls scroll.

### Charts from JSON, with no code

Four kinds of still are common enough that a lesson sets them up in its JSON
alone: a **timeline**, a **tree**, a **scale** comparison and a labelled
**plate**. Add them under the course's figures once (a course made with
`didactics-course new` has them already), and every lesson can use them by
id, as often as it likes:

```ts
import { charts } from 'didactics/charts';
export const FIGURES = { ...charts({ palette: COL, asset }), ...courseFigures };
```

A course figure with the same id wins. `palette` is what a `"color"` may
name (any CSS colour works too); `asset` resolves a plate's image path, as
the course's photos do. Each block's `"options"` hold every word and number
of the drawing, so the course file carries them and editing them there edits
the drawing. `lessonProblems` checks them, and the gallery shows every block
that uses a chart.

```jsonc
{ "type": "diagram", "id": "scale", "caption": "Thunder is rare on the coast.",
  "options": { "title": "Days a year with thunder", "unit": "days", "items": [
    { "label": "Fort Myers, Florida", "value": 90, "color": "sun" },
    { "label": "Seattle, Washington", "value": 6, "color": "dew", "bold": true } ] } }
// "quantity": "length" | "height" takes metres and shows the reader's units; "log": true for sizes far apart.

{ "type": "diagram", "id": "timeline", "caption": "…",
  "options": { "events": [
    { "at": 1946, "label": "Dry ice makes snow", "when": "Nov 1946" },
    { "at": 1947, "to": 1952, "label": "Project Cirrus" } ], "spacing": "time" } }
// "spacing": "even" gives each event the same room; "unit" follows each year ("Ma").

{ "type": "diagram", "id": "tree", "caption": "…",
  "options": { "layout": "across", "root": { "label": "Clouds", "children": [
    { "label": "Heaps", "note": "rising bubbles", "children": [{ "label": "Cumulus" }] } ] } } }
// "across" (an outline) fits any tree; "down" (root on top) only up to 6 leaves.

{ "type": "diagram", "id": "plate", "caption": "…",
  "options": { "image": "photos/cb-01.jpg", "width": 1200, "height": 800, "alt": "…", "credit": "NOAA",
    "labels": [{ "x": 0.5, "y": 0.1, "text": "Anvil" }, { "x": 0.2, "y": 0.8, "text": "Rain shaft", "side": "left" }] } }
// x and y are fractions of the image; labels sit in the nearer margin unless "side" says.
```

Every chart also takes a `"title"` (bold, over it), a `"note"` (muted, under
it) and a `"key"`, `[{ "color": "dew", "label": "wet" }]`, in a row under the
title: give one whenever a color stands for something the words don't say.
The caption is still the one text box under the figure. Charts, live charts
and maps stand on one ground, mixed from the course's own `--paper`,
`--panel` and `--panel-2` with a little grain; a course whose other drawings
have a ground of their own sets it with `--sheet` (top) and `--sheet-2`
(foot) in its tokens. No word is under 11 px on a phone, and a palette color
used for words is darkened until it reads (`deep` in `sheet`). A timeline sets its events at their true dates: a crowded stretch
moves the words, with a line back to the date, and never the dots. They are
stills; for one the reader works with, see the live charts next.

### Live charts from JSON

`live-charts` gives the figures a natural-history lesson reaches for most
often, set up from the block's options with no course code, so a course can
keep its own figure code for the simulations that need it:

| id | block type | goals | what the reader does |
| --- | --- | --- | --- |
| `hotspots` | `interactive_diagram` | `explore`, `find` | taps numbered spots on a picture to learn each part; or, with `find`, finds each part by name (a wrong tap flashes red and says what it was) |
| `compare` | `interactive_diagram` | `seen` | wipes between two pictures of one view, by slider or drag; or steps through three or more, with Play |
| `timeline-live` | `interactive_diagram` | `end`, `order` | plays through time, each event told as it is passed; or, with `order`, taps the events from earliest to latest and each goes on the line |
| `scale-guess` | `interactive_diagram` | `guess` | puts the items in order by eye, then the bars grow and what was out of place glides home; or judges one hidden bar in words against the others (see below) |
| `groups` | `interactive_diagram` | `sorted` | sorts things into two to four groups, one at a time, each ticked or crossed with why; the thing to sort has the ask and its buttons right under it, and the columns come below the text and grow as they fill (as bands across the figure when the things are whole sentences) |
| `id-key` | `interactive_diagram` | `keyed`, `every` | walks a key of paired choices to a name; with `specimens`, keys out each in turn. With `features` and `taxa` in place of `root`, a key entered anywhere: ticks features in any order until one candidate is left |
| `id-drill` | `quiz` | | names what each picture shows from a few names; every answer joins the review deck, like the end check's |
| `clue-board` | `interactive_diagram` | `clues` | one step at a time: with `guess`, picks the survivor first; then one button shows the clues in turn, each crossing out the ideas it rules out, with the steps marked across the top and the clues still to come as dashed rows, listed by name alone while the guess is open |
| `loop` | `interactive_diagram` | `round`, `next` | steps round a cycle of stages (tap or Next), each told with how it becomes the next; or, with `next`, builds the loop arrow by arrow, picking what each stage becomes |
| `regroup` | `interactive_diagram` | `switched` | switches between two or more trees of the same things (by looks, by genes); `follow` keeps one leaf and its closest kin bold; with `guess`, answers first |

Add them beside the charts, with the course's photo library so a picture can
be named by its id and credited from its record:

```ts
import { charts } from 'didactics/charts';
import { liveCharts } from 'didactics/live-charts';
export const FIGURES = { ...charts({ palette: COL, asset }), ...liveCharts({ palette: COL, asset, photos: { find: photoById, src } }), ...courseFigures };
```

A picture in any of them is `"photo": "<id>"` (from the library), or
`"image": "<path>"` with its `"width"` and `"height"` in pixels and an
optional `"alt"` and `"credit"`. Each takes `"textLines"`, the lines its text
box holds (default 3), so the controls stay put while the words change. The
goal is the block's `"goal"`; without one the figure is there to explore.
`lessonProblems` checks the options, and a problem shows in place of the
drawing without holding up the lesson.

```jsonc
{ "type": "interactive_diagram", "id": "hotspots", "caption": "Parts of a flower", "goal": "find", "task": "Find each part.",
  "options": { "photo": "lily-01", "spots": [
    { "x": 0.52, "y": 0.31, "name": "stigma", "text": "Where pollen lands." },
    { "x": 0.40, "y": 0.45, "name": "anther", "text": "Where pollen is made." } ] } }
// x and y are fractions of the picture. "intro": the words before any tap.

{ "type": "interactive_diagram", "id": "compare", "caption": "Muir Glacier", "goal": "seen", "task": "Wipe across.",
  "options": { "frames": [
    { "photo": "muir-1941", "label": "1941", "text": "Ice fills the inlet." },
    { "photo": "muir-2004", "label": "2004", "text": "Open water and trees." } ],
    "guess": { "ask": "How far has the ice gone back?", "options": ["Hardly", "A few km", "Out of sight"], "answer": 2 } } }
// Two frames wipe; three or more step, with Play ("seconds"). "guess" locks the slider until the reader picks.

{ "type": "interactive_diagram", "id": "timeline-live", "caption": "…", "goal": "order", "task": "Put them in order.",
  "options": { "events": [{ "at": 1859, "label": "Origin of Species", "text": "…" }, { "at": 1953, "label": "DNA's shape" }] } }
// The timeline's options (unit, spacing, when, color, to) plus "text" said in the text box. No goal or "end" plays through.

{ "type": "interactive_diagram", "id": "scale-guess", "caption": "…", "goal": "guess", "task": "Guess first.",
  "options": { "quantity": "height", "items": [{ "label": "Person", "value": 1.8 }, { "label": "Coast redwood", "value": 115 }],
    "guess": { "item": 1, "ask": "How tall is the tallest coast redwood?", "options": [40, 115, 300] } } }
// The scale's options; "options" are values in the items' units, the item's own among them.

{ "type": "interactive_diagram", "id": "groups", "caption": "…", "goal": "sorted", "task": "Sort all six.",
  "options": { "ask": "Sac or club?", "groups": [{ "name": "Sac fungi" }, { "name": "Club fungi", "color": "spore" }],
    "items": [{ "name": "Morel", "group": "Sac fungi", "photo": "morel", "why": "Spores in sacs in its pits." }] } }
// "group" is a group's name or its index; "clue" is shown with the name while it waits. Two to four groups.

{ "type": "interactive_diagram", "id": "id-key", "caption": "…", "goal": "keyed", "task": "Key out both.",
  "options": { "root": { "ask": "Needles or scales?", "choices": [
      { "text": "Needles in bundles", "name": "Pine", "about": "…" },
      { "text": "Needles single", "then": { "choices": [{ "text": "Flat, white-striped below", "name": "Fir" }, { "text": "Square, sharp", "name": "Spruce" }] } } ] },
    "specimens": [{ "name": "Spruce", "photo": "spruce-twig" }, { "name": "Pine", "hint": "the long-needled one" }] } }
// A choice has "then" (the next step) or "name" (where it ends). Without "specimens", "every" means reach every name.

{ "type": "quiz", "id": "id-drill", "caption": "Name the leaf", "task": "Name all five.",
  "options": { "ask": "Which tree?", "count": 5, "choices": 4, "items": [
    { "name": "Garry oak", "photo": "oak-leaf", "more": [{ "photo": "oak-bark" }], "why": "Rounded lobes, no bristles." } ] } }
// Wrong names come from the other items; "more" gives other pictures of the same thing. Each picture is its own review card.

{ "type": "interactive_diagram", "id": "id-key", "caption": "…", "goal": "keyed", "task": "Narrow it to one.",
  "options": { "features": [{ "name": "Leaves", "values": ["lobed", "toothed"] }, { "name": "Seeds", "values": ["acorn", "wing", "cone"] }],
    "taxa": [{ "name": "Oak", "traits": { "Leaves": "lobed", "Seeds": "acorn" } }, { "name": "Birch", "traits": { "Leaves": "toothed", "Seeds": ["cone", "wing"] }, "photo": "birch" }] } }
// A key entered anywhere. A trait may be a list where it varies; a feature left out fits any value. Up to 12 taxa; "specimens" as above.

{ "type": "interactive_diagram", "id": "clue-board", "caption": "…", "goal": "clues", "task": "Guess, then show the clues one by one.",
  "options": { "ideas": [{ "name": "A rotted conifer" }, { "name": "A fungus", "text": "…" }, { "name": "A lost lineage" }],
    "clues": [{ "name": "Tubes, not wood", "text": "Built of tangled tubes, no wood cells", "rules": ["A rotted conifer"] }],
    "end": "Said once every clue is shown.", "guess": "Which idea survives?" } }
// "rules" names the ideas a clue rules out (or their indexes). Two to six ideas and up to six clues; "guess" needs the clues to leave one.

{ "type": "interactive_diagram", "id": "loop", "caption": "…", "goal": "next", "task": "Build the loop.",
  "options": { "title": "The rock cycle", "stages": [
    { "name": "Sediment", "note": "lesson 2", "color": "sand", "how": "buried and cemented", "text": "Said at this stage." },
    { "name": "Sedimentary rock", "how": "heated, squeezed" }, { "name": "Magma", "how": "cooled" } ] } }
// Three to eight stages; the last leads back to the first. "how" sits beside the arrow to the next stage; "middle" puts words in the middle of a small loop.

{ "type": "interactive_diagram", "id": "regroup", "caption": "…", "goal": "switched", "task": "Guess, then switch.",
  "options": { "follow": "Fungi", "guess": { "ask": "…", "options": ["The oak", "The horse"], "answer": 1 },
    "views": [
      { "label": "By looks", "text": "…", "root": { "label": "", "children": [{ "label": "Plants", "children": [{ "label": "Moss", "color": "leaf" }, { "label": "Fungi" }] }, { "label": "Horse" }] } },
      { "label": "By genes", "text": "…", "root": { "label": "", "children": [{ "label": "Moss" }, { "label": "", "children": [{ "label": "Fungi" }, { "label": "Horse" }] }] } } ] } }
// Each view is a tree (the tree chart's nodes: label, note, color, children) holding the same leaves. A leaf keeps the colour it is first given in every view.
```

A live map is in `maps` (next): `map-live`.

`scale-guess` asks its question in one of three forms, set by its `guess`.
Pick one a reader can reason out from the bars and the text above them:

```jsonc
// Put them in order. Values within `near` (a ratio) may go either way round; `items` orders some and draws the rest with the answer.
"guess": { "order": "up", "ask": "Which holds least?", "ends": ["least", "most"], "near": 1.2, "items": [0, 1, 3], "why": "Drying and aging free it." }
// Judge a hidden bar in words. `also` hides others that would give it away; `mark` is a dashed line to judge it against; `why` has a line for each option.
"guess": { "item": 3, "also": [4], "ask": "How does it compare?", "options": ["Shorter", "Much longer"], "answer": 1, "why": ["…", "…"], "mark": { "value": 50, "label": "half" } }
// Pick from numbers, only where the other bars let a reader place it.
"guess": { "item": 1, "ask": "How tall?", "options": [30, 115, 400] }
```

`"max"` beside `items` carries an even scale past its longest bar, so a hidden
one does not show its size by the room left for it. A guess is kept in its
own words, so a block can change form without marking an earlier reader's
pick; a figure in code does the same with `guessFirst`'s `version`.

### Maps of real places

`maps` draws a fixed view of a real place from a grid of heights, so a
figure can make the light, the water level or the rock underneath a cause.
A relief is made once, ahead of time, by a script that writes
`public/maps/<name>.png` (heights in the Terrarium encoding) and
`<name>.json` (where it lies, its credit and licence, and the command that
made it). Nothing is fetched from a map service while reading, so maps work
offline once those files are saved (add `'maps/*'` to `precache`).

```ts
import { loadRelief, mapView, mapLabels, outcrops } from 'didactics/maps';
const relief = await loadRelief(asset('maps/bath'));
const view = mapView(relief);                          // view.node goes in frame({ drawing: view.node })
view.paint({ sun: { azimuth: 315, altitude: 35 }, water: 0 });
view.svg.append(...mapLabels(view, [{ lon: -2.36, lat: 51.38, text: 'Bath' }]));
```

A still map needs no code: spread `maps({ palette: COL, asset })` with the
charts and use the `map` id.

```jsonc
{ "type": "diagram", "id": "map", "caption": "…",
  "options": { "relief": "maps/auvergne", "sun": { "azimuth": 300, "altitude": 35 },
    "labels": [{ "lon": 2.964, "lat": 45.772, "text": "Puy de Dôme" }],
    "lines": [{ "points": [[2.9, 45.8], [3.0, 45.85]], "color": "rose", "dashed": true }] } }
// "water": metres (sea level is 0), "ground": "height" for a ramp by height, "exaggeration", "title", "note".
// "lakes": [{ "lon": 6.85, "lat": 46.9 }] draws each lake from a point on its water (the flat ground joined
// to it, `lakeMask`): lakes at different heights, without one level flooding the low valleys around them.
// "areas": [{ "points": [[lon, lat], …], "color": "heat", "opacity": 0.45 }] fills zones under the lines,
// clipped to the map; "key": [{ "color": "heat", "text": "Garnet" }] puts swatches under it.
```

A label takes the side it asks for (`"side"`, right by default) unless it
would run over another label, a dot, the scale bar or the edge; then it moves
to a free side. An `"area"` label, for a sea or a range, is in italics.

`maps(...)` also gives `map-live` (`interactive_diagram`, goals `explore`
and `end`): a map's options plus places to tap, a water level to raise, or
steps to play through, one slider a map.

```jsonc
{ "type": "interactive_diagram", "id": "map-live", "caption": "…", "goal": "end", "task": "Raise the sea.",
  "options": { "relief": "maps/puget", "flood": { "from": 0, "to": 120, "label": "Sea level", "text": "Ice-age sea levels were 120 m lower." } } }
// "spots": [{ "lon", "lat", "name", "text" }] to tap ("explore": every one tapped);
// "stages": [{ "label", "text", "lines", "areas", "labels" }] drawn over the base map, with Play ("end": the last stage).
```

### Leaving a lesson part way

A reader who leaves a lesson part way (another page, a reload, the app
closed or updated) comes back to where they were. `lessonView` does this by
itself and keeps it in the save under `resume`, by lesson id:

- the parts already passed open without their Continue buttons, and the
  page scrolls back to the block that was at the top of the screen;
- figures whose tasks were done count as done, and every figure's sliders
  are put back where they were (only sliders the figure leaves unlocked, so
  a guess-first figure still waiting for its guess stays locked);
- each check's score is kept, so the summary's score adds up the same;
- a footnote popup is never reopened.

It is saved at once when a task is done or a part is passed, a moment after
a slider or the scroll stops, and when the page is hidden or closed.
Finishing the lesson (the button under the check) forgets the place but
keeps the sliders and what the figures kept. A lesson already finished opens
with nothing to do first: its summary at the top, under the title, then every
part with no buttons between them, figures counted done (`t.restored`) and
set as they were left, so a guess-first figure finds its guess and opens. It
keeps no place on the page.

A figure with a state worth coming back to (a guess made, quiz answers
given, a random deal) keeps it with `t.keep(state)` (any JSON) and puts
itself back from `t.kept` when built. `t.restored` says its task was done on
an earlier visit, for a figure that unlocks more once done:

```ts
const markIt = lockIn('Mark it', () => { t.keep(pick.picked()); /* …unlock… */ });
if (typeof t.kept === 'number') { pick.pick(t.kept); markIt.click(); }
```

For a quiz, keep the random seed and the answers, and on build replay the
answers and go on from the next question; a finished one reports its score
again. Clouds' `quizzes.ts` (the check, sort, names) and its six
guess-first figures show how.

On the lesson board, show "Continue" instead of "Start" when
`resumeFor(save.resume, id, lesson)` finds something. A lesson can be
skipped with `skipLesson(save, id)`: it records `skipped: true` (not done, no
score), `passed(save, id)` is then true so the next lesson opens, and the
skipped one can still be started. Finishing it later replaces the skip.
Clouds' home view shows both (a Skip button on the lesson that is next).

A resume belongs to one version of a lesson. `lessonSignature` hashes the
type of every block and each figure's name, goal, task and options, but not
the words, so editing text keeps readers' places, while adding, moving or
re-optioning a figure drops them (they start that lesson over). The record
has its own `v: 1`; one that can't be read is dropped and the rest of the
save loads as before.

### A lesson, as JSON

```json
{
  "id": "levers", "n": 1, "title": "Why a long handle helps",
  "teaches": "How a lever trades distance for force",
  "parts": [
    { "title": "The seesaw", "blocks": [
      { "type": "text", "text": "Push near the **pivot** and it barely moves; push at the [[end|effort]] and it swings." },
      { "type": "interactive_diagram", "id": "lever", "caption": "A plank on a pivot", "task": "Find the balance point", "goal": "balance", "aspect_ratio": 2 },
      { "type": "diagram", "id": "crowbar", "caption": "A crowbar is a lever too", "aspect_ratio": 1.66 },
      { "type": "key_ideas", "title": "Hold on to", "points": ["Turning = force × distance from the pivot."] }
    ]},
    { "title": "Check", "blocks": [ { "type": "quiz", "id": "check", "caption": "Three questions", "task": "Answer them" } ] }
  ],
  "summary": [
    "A lever trades distance for force: a long push at the end moves a heavy load a short way.",
    "What turns a lever is force × distance from the pivot."
  ]
}
```

Every block has a `type` (`blocks.ts`):

| `type` | Fields | What it is |
| --- | --- | --- |
| `text` | `text` | A paragraph |
| `key_ideas` | `title`, `points` | The few ideas to hold on to, set apart |
| `interactive_diagram` | `id`, `caption`, `task?`, `goal?`, `options?`, `aspect_ratio?`, `guide?` | A live figure the course draws (made with `figure`) |
| `diagram` | the same | A still (a plain factory) |
| `quiz` | the same | A quiz or the check (made with `quiz` or `check`) |

The last three are callouts: the lesson names the thing by `id`, and the
course maps each id to its code (the `figures` map handed to `lessonView`).
An id with no code yet shows as a dashed box, `aspect_ratio` (width / height)
wide, reading "Diagram crowbar goes here", and holds no one up, so a lesson
can be written and read before its drawings exist. `lessonProblems` lists
such ids (pass `{ allowPlaceholders: true }` while drafting), and a callout
whose `type` does not match its code.

Text markup: `**bold**`, `*italic*`, `[[words|key]]`, which colours the
words with `COL[key]`, and `[^id]`, a footnote. A part opens once every task
in the part before it is done. The last part is the check. After it comes
the `summary`, three or four takeaways (two to five) that each hold on their own (the same
markup as text, less footnotes), in a dark box that stands apart from the
paper, with the check's score; it also heads the lesson whenever it is opened
again. A lesson from before 0.14.0, with `learned` and `next`, is read with
`learned` as its summary (`upgradeSummary`, applied to loaded course files
too).

### The field guide

Every course gets a page at `/field-guide`, in the menu as "Field guide"
before the encyclopedia and Review, that the reader earns as they go: each
lesson marked done (finished, or marked done on the home page; a skipped
lesson is not) adds its summary points under its name, the trunk first and
then each branch the reader has started, in its colour. Before anything is
done it says how it fills in and links to the next lesson. A button prints
it or saves it as a PDF: on paper it is black on white, without the menu,
the buttons or the count of lessons still to come, and no lesson is split
across two pages. It reads the summaries from the lessons `defineCourse`
is given, with any edits loaded in Settings, so a change to a summary shows
in both places.

A figure goes in only when its block says so: `"guide": true` on a
`diagram` or `interactive_diagram` (never a quiz) puts it under the
lesson's summary, drawn by the same code with the same `options` and its
`caption`. Keep it to the few worth keeping as a reference, such as a
photo of a mineral or a chart of the rock families; a portrait rarely is.

**Plates.** A course can make its guide an illustrated book. It passes
its plate drawings, `fieldGuide: { plates: { stones: (options) => svgNode } }`,
and a lesson gives its plate in its JSON:

```json
"plate": { "draw": "stones", "options": { "species": ["diamond", "graphite"] },
  "title": "Diamond and graphite",
  "keep": ["**Bonds decide hardness.** …", "**Wet it or break it** before naming a stone …"] }
```

A done lesson with a plate then shows as Plate *n* (numbered in the
course's order among the lessons with plates): the drawing, the `keep`
lines, and a link back to the lesson. The contents at the
top shows every plate as a thumbnail, the ones still to earn as empty frames.
A lesson without a plate keeps its summary, and without `plates` the guide
is as before. The summary and the plate say different things: the summary
recaps the lesson as read, story and all; `keep` holds two to four lines a
reader would look up a year later (a field mark, a rule of thumb, how a thing
is named), with no dates, names or anecdotes unless they are the thing to
remember (Rob, 2026-12-24: no story line on a plate). A plate
is drawn in code, in the course's diagram style, never an image file, so
the guide stays light; it is drawn twice (large and as a thumbnail), so it
should be quick and still.

`fieldGuide: false` turns the page off, and `{ label, intro }` renames it or
changes its opening words. A course that shows the guide inside a page of its
own (Clouds, as a tab of its own field guide) passes `fieldGuide: false` and
appends `fieldGuideBody({ title, lessons, branches, store, prose, figures,
heading: false })`, calling its `close` when the page goes.

Lessons written in the earlier shape (`"kind": "text" | "key" | "figure"`)
convert with `npx didactics-course upgrade <folder>`, or `upgradeLesson` in
`course`; readers' places in a lesson survive the change. The command line
keeps each file's layout (`formatJson`): every block and list keeps its line
breaks, so one written on one line stays on one line, and one opened on its
parent's line, like `{ "type": "key_ideas", "title": "…", "points": [` with
a point on each line after it, comes back that way.

### The whole course as one JSON file

To revise a course in one place, put all its words in one file and back:

```sh
npx didactics-course export src/data --title Levers --out course.json   # every .json under src/data
npx didactics-course export src/data --code src                         # and the words written in the code under src
npx didactics-course import course.json                                 # each file back to its path
npx didactics-course import course.json --dry-run                       # say what would change
```

The file is `{ "format": "didactics-course", "version": 1, "title", "exported", "_howTo", "files" }`,
with each JSON file of the course under its path from the repository root
(lessons, and anything else kept in JSON, such as quiz cards or
a glossary). Import checks every lesson's blocks before it writes anything.
Run both from the repository root.

With `--code`, the file also has `"code"`: the words the course writes in
its source files (a figure's labels and running commentary, headings,
buttons, a check's feedback), one table per file, each string as written →
as edited:

```json
"code": {
  "src/figures/lever.ts": {
    "Push down here": "Push down here",
    "The load rises ${height(h)}": "The load rises ${height(h)}"
  }
}
```

Edit the right-hand side only; the left finds the string in the code. A
template keeps its `${...}` parts (they may move), and a string the code
uses twice is listed once. Import writes each edited string back into its
source file, in the quotes it had, after checking all of them. Which strings
are words is a guess (`isProse` in `code-text`: a capitalised word, or
letters with a space), so ids, class names, CSS and paths stay out; the
course's `typescript` package reads the code, so nothing in a comment is
taken for words.

The same file works inside the app, so a reader without the repository (on
a phone, say) can download the course, edit it, and read the edited text in
the real lessons before anyone commits it. Make the edits first thing the
app does, in a module the entry imports before anything else:

```ts
// src/course.ts
import { courseEdits, courseFiles } from 'didactics/course';
export const COURSE = courseEdits({
  key: 'levers.course', title: 'Levers',
  files: courseFiles(import.meta.glob('/src/data/**/*.json', { eager: true, import: 'default' })),
  // Optional: the words in the code too, from lessonApp's build (its own chunk, loaded on download).
  code: () => import('virtual:didactics/code-text').then((m) => m.default),
});

// src/env.d.ts, for the line above
declare module 'virtual:didactics/code-text' {
  const code: import('didactics/code-text').CodeText;
  export default code;
}

// src/main.ts
import './course';            // first: the edited words go in before any module reads them
…
import { courseSection } from 'didactics/course-view';
settingsView({ …, sections: courseSection({ edits: COURSE, fileName: 'levers-course.json' }) });
```

`courseEdits` keeps a loaded file in localStorage (only the files that
differ) and puts its words into the very objects the course's modules
import, so nothing else in the course needs to know about it. Settings then
has **Download the course**, **Load edited text** (which reports what is
wrong with a file instead of loading it) and **Back to the built-in text**.
Pass `pieces` (`{ label, files, code?, fileName? }`, such as one per
lesson) and Settings offers a menu instead: **All**, or any one piece, each
downloaded as its own course file with `"part"` set. Loading a piece's file
changes only what it holds; other edits stay.
Edited words from the code are swapped in as the page shows them
(`liveCodeText`), so they read right in the page and its SVG drawings, but
not in words painted on a canvas; import them in the repository to make
them stick. `lessonApp` scans `src` by default; `codeText: ['src', 'lib']`
or `codeText: false` changes that.

### Footnotes

A footnote opens in a small popup beside the text, which the reader closes
with its ×, Escape or a tap elsewhere, instead of sitting at the foot of the
page. Put the marker straight after the word or sentence it belongs to, with
no space, and the note in the lesson's `footnotes` table under the same id:

```json
{ "type": "text", "text": "A longer handle turns the nut more easily.[^torque]" }

"footnotes": {
  "torque": { "kind": "technical", "title": "Torque", "text": "Engineers call turning force **torque**: force × distance." },
  "archimedes": { "kind": "digression", "title": "Give me a lever", "text": "…" }
}
```

There are two kinds, coloured apart: `technical` (a term or detail the main
text does without; `--fn-technical`, teal by default) and `digression` (a
side trip off the main line; `--fn-digression`, rose). Markers show as small
raised numbers counted through the lesson, and each note's popup names its
kind ("Technical note", "Side trip"). `footnoteLegend` still makes a
one-line key for a page that wants one; the lesson's top no longer carries
it. Technical notes also go into the glossary; add
`"glossary": false` to keep one out, `"glossary": true` to put a digression
in, or a string to list it under another term. On a screen 1180px or wider
(`SIDE_NOTES_FROM`), a lesson shows every note in the right-hand margin
instead, level with its marker's line, as in the margin of a book; clicking
a marker then points out its note, and the popup is for narrower screens.
`sideNotes(scope, signal)` does the same for any other page of text.
`lessonProblems` reports a
marker with no note and a note with no marker. Use them sparingly: a note
for what would trip up a casual reader, or what is interesting but off the
line, not for every term. Clouds keeps it to about four per lesson.

### Encyclopedia (optional, for a site of courses)

One encyclopedia for every course on a site: short entries on the ideas,
people, places and things the lessons rest on, each with what it is, why it
matters, links to other entries, the lessons in any course that teach it,
and its Wikipedia article (opened in a new tab). Each course is an entry
too, whose page is its one-page glossary: its key people, ideas and things,
a line each, and its reference tables.

The entries live once, in a folder beside the courses, one JSON file per
course (`encyclopedia/geology.json`):

```jsonc
{
  "course": { "line": "…", "text": ["…"], "people": ["james-hutton"], "ideas": ["deep-time"], "things": [],
              "tables": [{ "title": "…", "columns": ["Era", "Began"], "rows": [["Cenozoic", "66 million years ago"]], "note": "…" }] },
  "entries": {
    "james-hutton": {
      "kind": "person",            // idea | person | place | thing
      "title": "James Hutton", "also": ["Hutton"], "dates": "1726–1797",
      "line": "One sentence: who, or what it is.",
      "text": ["One to three short paragraphs, with [[deep time]] links."],
      "matters": "Why it matters.",
      "see": ["deep-time"],
      "learn": [{ "course": "geology", "lesson": "siccar", "for": "Read the gap" }],
      "wikipedia": "James_Hutton"
    }
  }
}
```

The build reads the folder and every course's course.json and lesson
titles (`lessonApp({ …, encyclopedia: { dir: '../../encyclopedia', courses: '..' } })`),
and serves them as `virtual:didactics/encyclopedia`. Hand that to
`defineCourse({ …, encyclopedia: { data, course: 'geology' } })`: the
Encyclopedia page joins the menu (`/encyclopedia`, `/encyclopedia/:id`), the
course's own file goes into Settings' download of its words, glossary terms
and technical footnotes with an entry link to it, and lesson text links in
with `[[words]]` (an entry by title or other name) or `[[words|@id]]`, also
inside `**bold**`. A tap opens a small card; its link opens the entry. A
lesson in another course opens that course in its folder (`../<course>/`,
at its course.json `lessonPath`, default `/lesson`). `encyclopediaProblems`
and `entryLinkProblems` are for a content test.

A course needs no file of its own to turn the encyclopedia on. A course with
none gets an entry made from its course.json (`subtitle` as the line,
`summary` as the text), and every course's own terms join its encyclopedia
as entries of kind `term`: its technical footnotes, its glossary's
`entries`, and `encyclopedia.terms` (a glossary file kept on a page of its
own). A term is left out when a written entry has its name, it files under
Ideas, and footnotes and glossary terms never point at their own copy. The
course's page then lists the entries from other courses whose lessons send
readers to it, and its terms. To write the course's file
back from a downloaded course file: `didactics-course import course.json
--map encyclopedia/=../../encyclopedia/`.

### Glossary (optional)

```ts
import { glossaryFromFile, glossaryFromLessons, glossaryView, mergeGlossary } from 'didactics/glossary';
import terms from './glossary.json';      // { "fulcrum": { "term": "Fulcrum", "text": "…", "lesson": "levers", "also": ["pivot"] } }
const entries = mergeGlossary(glossaryFromFile(terms), glossaryFromLessons(LESSONS));
page.append(glossaryView({ entries, prose, lesson: (id) => ({ href: `#/lesson/${id}`, label: 'Lesson 1' }) }));
```

The view is a search box (it searches terms, `also` names and definitions),
a row of letters to jump by, and the terms A to Z, each with a tag linking to
its lesson. An entry with `open` becomes a button, for an app with more to
show; Clouds opens a cloud's photo card with `sheet()`. A term listed twice
keeps its first entry, so pass the lists in order of preference.

### The app

```ts
// src/main.ts
import 'didactics/styles/kit.css';
import './tokens.css';                         // your colours and fonts (see below)
import { defineCourse } from 'didactics/app';
import { courseFiles } from 'didactics/course';
import levers from './lessons/levers.json';
import { leverFigure } from './figures/lever';
import { checkFigure } from './figures/check';
import { prose } from './figures/kit';

defineCourse({
  id: 'levers',                                // keeps levers.save, levers.course; files levers-save.json, levers.html
  title: 'Levers', subtitle: 'Why a long handle helps',
  lessons: [levers],
  figures: { lever: leverFigure, check: checkFigure },
  prose,
  // Optional: Settings can download the words to edit and load them back.
  text: { files: courseFiles(import.meta.glob('/src/lessons/*.json', { eager: true, import: 'default' })) },
});
```

`defineCourse` makes the save (progress only, metric; `save: { units,
fixedUnits }` to change that, or `save: { store, empty }` to hand in
your own), the top bar with its page menu, a home page with the lessons as a
tree (`branches` for forks, `welcome` for words under the title, `hero` for a
picture across the top with the title over it: draw it 1440 by 520 with
`preserveAspectRatio="xMidYMax slice"`; a phone sees about the middle 430,
the title's middle sits 37.5% down at every width, so keep the top middle calm
and put the detail low and at the sides), the lesson
player at `/lesson/:id` (`lessonPath` to change it; `lesson: { hero, intro,
noun, countComing }` for its other options), Settings, the update
banner in a build, and the overflow strip in dev. It returns `{ store, empty,
router, shell, text, asset }`. More, each optional:

- `release: { version, stage, date, note?, history? }`: the course's version
  and whether it is in beta (`'beta'`, version 0.x) or released (1.0 and
  up). A beta gets a slip under the welcome on the default home page saying
  what beta means (`releaseSlip(release)` puts it in a home of the course's
  own); Settings' About gives the version and the latest notes. The version
  goes up when the author says so, not with every change, and progress is
  kept by lesson id, so neither touches a reader's save.
- `pages: [{ path, view, label?, fullScreen? }]`: the course's own pages; a
  label puts one in the menu. `menu: ['/home', '/lab', '/quiz', '/settings']`
  orders the menu.
- `home`: a home page of the course's own.
- The review page at /review is always there (`review: false` for none;
  `review: { blurb?, sitting?, html?, label? }` to change it): every check
  question the reader answers is kept there, in a deck per lesson, and asked
  again on Anki's schedule. `quiz: { deck, blurb, media? }` adds the course's
  own flash cards to it, a few new ones a day. /quiz opens /review, and a
  `menu` that names '/quiz' shows Review in its place.
- `glossary: { entries? }` adds
  /glossary (the lessons' technical footnotes, and `entries` first);
  `photos: { photos, name?, intro?, after? }` adds /credits, linked from
  Settings.
- `text`: the course's words, as `courseEdits` options or edits already made
  (make them in a module the entry imports first when the course's modules
  copy words out as they load, as Clouds' `src/course.ts` does);
  `textPieces: { modules: import.meta.glob('/src/figures/*.ts', { eager: true }) }`
  makes a downloadable piece per lesson, its file and the words in its
  figures' code (`files` and `alongside` add to a piece; or give the
  pieces themselves).
- `site` (the live URL, for the one-file copy opened from disk), `oneFile`,
  `offline: { noun, retire? }` (Settings' Offline section: how many of the
  course's large files, the build's `offline.json`, are on the device; on a
  site whose worker precaches only the pages, a button saves them all), `splash`, `update`, and `settings` for anything else on
  that page (units label, more sections).

Clouds' `src/main.ts` uses nearly all of them. A course that wants a
different arrangement can still put the parts together itself:

```ts
const shell = appShell({ mount: document.getElementById('app')!, title: 'Levers', nav, fullScreen: (p) => p.startsWith('/lesson/') });
new Router(shell.outlet, { before: shell.before })
  .add('/home', home)
  .add('/lesson/:id', lessonView({ lessons, figures, store, prose }))
  .add('/settings', settingsView({ store, empty, appName: 'Levers', saveFile: 'levers-save.json' }))
  .start('/home');
```

"Lesson 3 of N" counts the lessons that are written. A course whose home
page shows its whole plan, drafted lessons too, passes `countComing: true`
to `lessonView` (or `of: (lesson) => n` to say exactly).

`appShell` is the top bar: the wordmark on the left (a link home) and a
dropdown of the pages on the right, showing the current page's name; from
960px wide the pages show as a row of tabs instead (`pageMenu(…).tabs`). Pages
for which `fullScreen` is true hide the bar. `title` can be words or a node,
and `mark` puts a logo before it, such as
`el('img', { src: 'icons/icon.svg', alt: '' })`, with the words stacked
beside it (kit.css sizes the mark to the words). Its parts, `topBar` and
`pageMenu`, can be used on their own, for a bar with more in it.

How updates reach an installed app: a waiting service worker only takes over
once no page uses the old one, and an installed app (on Android especially)
is resumed or reloaded in the same window rather than closed, so left alone
it stays on the old version, and the banner's offer comes back each time.
`watchForUpdates` looks for a new sw.js at launch, on return to the
foreground, on coming back online and every half hour, and applies one
itself: straight away at launch if the player has not touched anything yet,
from the banner's Reload, or else the next time the app goes to the
background, so it opens on the new version. Applying is a reload that keeps
the URL hash; save anything else, such as the step a lesson is on, in
`beforeReload` or as it changes.

To tell which version an installed app is on, `defineCourse` puts
`versionFoot` at the foot of the page menu: the course's release ("Clouds
0.4 beta") and its build, the commit and the time it was built in the
reader's time zone (`__APP_BUILD__`, which `lessonApp` defines from
`buildStamp`). Its Check for updates button calls `checkForUpdates()`, which
fetches sw.js now and, if there is a new version, applies it straight away;
otherwise it says "Up to date" or that the app is offline.

`lessonView` also takes these options:

- `hero(lesson)`: the picture above the paper.
- `intro(lesson)`: extra lines under the lede, such as Clouds' chips naming
  the clouds a lesson introduces.
- `home`: the route the back arrow goes to.
- `noun`: what a lesson is called. The default is "Lesson".
- `branches` and `lessonPath`: for the buttons at the lesson's end (see
  below). `defineCourse` passes both.

A lesson with a `"tease"` (a line or two opening its mystery, without the
answer) has it shown at the end of the lesson before, over the button.
A lesson ends, under its summary, with Next lesson, a "Start the X branch"
button for each branch that forks off it, and Back to the lessons. They come
from `onward(lessons, branches, id, save)` in `tree`: next is the following
lesson on the lesson's own line (trunk or branch); where the line ends, or
runs into a lesson not written yet, it is the tree's Next lesson instead. A
lesson that is `coming` or has no parts is never offered. With nowhere
further to go, Back to the lessons is the only button.

A lesson marked `coming`, or with no parts, is not written yet: opening it
goes back to `home`, so a tree or list can show it without a guard of its own.

If you put extra fields on your lessons, such as Clouds' `clouds` and `sky`,
type them as `interface MyLesson extends Lesson<FigureId> { … }`.

### The lesson tree

`treeView` draws the lessons as a trunk running down the page, with each
branch forking off the trunk lesson it grows from as a pill that opens into
its own rail. Give each lesson a `branch` (left out on the trunk), `needs`
(what it rests on) and `betterAfter` (what helps), and mark unwritten ones
`coming`. Every written lesson opens, whatever is done: a reader may have done
the earlier ones on another device, or know them already. Unmet `needs` and
`betterAfter` make a lesson `soft`, and its card says "Better after ...".
Exactly one lesson is Next: the first trunk lesson not yet passed whose
`needs` are passed, or once the trunk is done, the first branch lesson with
everything before it passed. The app draws each lesson's card from the
`TreeNode` it is handed (`state`, and the `missing` (unmet `needs`) and
`wanting` (unmet `betterAfter`) lessons; `missing` leaves out the trunk lesson
just before, which the trunk's order already says).

A branch's `color` (any CSS colour) draws its pill, rail and title, and also
its done lessons: the dot, the card's left edge and the Again button take the
colour with a fifth white mixed in, so the darker ones still read on the card.
A branch with no `color` keeps the trunk's teal (or the course's `--go-done`).

Give each branch a `kind` as well, so a colour means the same sort of branch
in every course. `BRANCH_KINDS` lists the four, each with a glyph drawn
before the branch's title on its pill and on its lessons' band, and the
shades of kit.css it takes its `color` from:

| `kind` | What it is | Glyph | `color` from |
| --- | --- | --- | --- |
| `local` | The Pacific Northwest: places the reader can visit | pin | `--b-sound`, `--b-fir`, `--b-moss`, `--b-lichen` |
| `people` | People and places: history, society, other cultures | two people | `--b-madder`, `--b-plum`, `--b-clay` |
| `hands-on` | Doing it: fieldwork, tools, the studio, keying | hand | `--b-violet` |
| `further` | Going further than the trunk | arrow | `--b-gold`, `--b-ember`, `--b-ice`, `--b-moon`, `--b-sky`, `--b-sand` |

```ts
{ id: 'seattle', title: 'Seattle', promise: 'A fault under downtown', from: 'faults', kind: 'local', color: 'var(--b-fir)', prefix: 'S' }
```

`branchKindProblems(branches)` reports a branch whose colour is not one of
its kind's shades, for a course's content test. Two branches of a kind in
one course take different shades.

Beside the go button, `markToggle(save, id, store.update, redraw)` gives the
small Mark done / Mark not done button (`markDone` and `markNotDone` in
`progress`), and `doneLine(rec)` the line under a done card: its check score,
or "Done" for one marked done with no check taken. A lesson can be marked done
from its own top as well (a small Mark done at the end of the line under the
lede, which asks once before it acts), and each part's Continue offers "or mark the whole
lesson done" while it waits for the part's tasks. `courseHome` and
`lessonView` do all of this by themselves.

Each card not done also carries an effort badge under Mark done, `effortBadge(save, lesson)`
from `effort-badge`: "~14 min · 3 labs" for a lesson not begun, "~6 min left"
for one left part way. `effort` works it out from the lesson's JSON with no
DOM (`lessonEffort`, `effortLine`; compiled into `lib/` so the catalog runs it
at build time for its desk): the words at 180 a minute (text, key ideas,
captions, tasks), 2 minutes for each live figure (a lab), half a minute for
each still and 2 for each quiz, kept per part. `courseHome` adds the badge by
itself; a course drawing its own cards calls `effortBadge`.

### The course map

`course-map` draws the whole tree small, in a drawer opened from a button in
the top bar of the home page. The trunk runs down as numbered stations;
each branch leaves to the right as a line of small boxes in its colour, and
each bridge to the left, dashed, ending in its course's icon. A box has no
title: a check for a lesson done, a ring for Next, and inside the Android
app a speaker for a lesson heard (never on the web). A trunk lesson with two
branches takes two rows, so the second branch bends down a row. Tapping a
box closes the drawer and scrolls the home page to that lesson's card,
opening its pill and flashing the card (`showInTree`). A course of eight
lessons or fewer with no branches or bridges gets no map (`worthAMap`).

A branch's and a bridge's name on the map is its `short` (one or two words),
or its title without a leading "The", cut to fit:

```ts
{ id: 'floods', title: 'The ice age floods', short: 'Floods', from: 'kettles', ... }
```

`courseHome` adds the map by itself. A home page of a course's own that
draws a `treeView` adds it in its view and returns the cleanup:

```ts
const unmap = courseMapButton(page, {
  data: () => courseMapData({ lessons, branches, save: getSave(), bridges: bridgesHere(site, 'clouds', passedNow), site }),
});
return () => { unmap(); unplace(); };
```

`courseMapData` reads the tree's states, `courseMapLayout` places everything
(numbers only, for tests) and `courseMapSvg` draws it; `courseMap` is the
button and drawer with no top bar of its own.

### Days in a row

`streak` counts the days running, up to today, on which a lesson was first
finished. It reads each lesson's `finishedAt`, which since 0.48.0 is the
reader's own calendar day (before, the UTC day, so an evening lesson in
America could land on the next day). A streak still stands on a day with no
lesson finished yet, and ends once a whole day passes without one. Days from
several courses' saves can go in together:

```ts
import { finishDays, streak } from 'didactics/streak';
const days = streak(saves.flatMap((s) => finishDays(s.lessons))); // 3: yesterday, the day before, and today
```

### Bridges between courses

A bridge is a short course that joins two courses on a site. It shows in
both courses' trees as a fork after the trunk lesson where this course has
covered what it leans on: a dashed pill like a branch's, with the bridge
glyph (`kind: 'bridge'`, colour `--b-bridge`), its title, "A bridge with
<other course>" and its promise. Under the pill, always shown, one line
for each side says how ready the reader is, with a dot that is full, half
or empty: "Dirt: ready", or "Geology: better after Layers and Sand" with
links to those lessons in the other course. The other course's progress is read from its save in
localStorage (the courses share an origin). Nothing is locked; the lines
are a hint of how approachable the bridge is. The pill opens a rail of the
bridge's lessons: Coming while the bridge has no `folder`, and once its own
course is written, Open links into it, counted done from its save.

The bridges are the site's, in one JSON file (an array, or an object with a
`bridges` array such as a catalog's map), served with the encyclopedia:

```ts
lessonApp({ …, encyclopedia: { dir: '../../encyclopedia', courses: '..', bridges: '../../catalog/map.json' } })
```

```jsonc
{ "id": "rock-soil", "title": "From rock to soil", "between": ["geology", "soil"],
  "promise": "Weathering, wind-blown loess and the till the glaciers left.",
  "in": { "geology": { "after": "families", "needs": ["dunes", "families"] },
          "soil": { "after": "made-of" } },
  "lessons": [{ "id": "rot", "title": "How rock rots", "teaches": "…" }],
  "folder": "rock-soil" }   // once written
```

`defineCourse` with `encyclopedia` draws the bridges that join its course
by itself. A fork whose `after` is not on the trunk goes at the trunk's
end. `bridgeProblems(site)` reports a place in a course the bridge does not
join, a lesson that course does not have, or a placed bridge with no lessons.
A home of the course's own adds them with `bridgeForks({ site, course, trunk, passed })`, which gives the forks to put after each trunk lesson by id: pass it to `treeView`'s `forks`, or append them after a lesson's card in a list of its own.

### Inside the Android app: episodes and labs

The Courses Android app shows the site in a WebView and plays each lesson as
a spoken episode, made on the phone by a local voice from a script the site
build writes (`episode`). The listener hears the prose first; the figures,
the paragraphs that explain them and the check wait on the lesson's **lab
page**, `#/lesson/<id>/lab`, which `defineCourse` routes. Doing every task
there finishes the lesson, as the lesson page does.

Paragraphs carry an optional `audio` tag in the lesson JSON:

```json
{ "type": "text", "text": "Drag the slider to pull the plates apart.", "audio": "figure" }
{ "type": "text", "text": "So the middle of the rift drops.", "audio": "only" }
{ "type": "text", "text": "Its floor sinks 1500–2000 m.", "say": "Its floor sinks fifteen hundred to two thousand metres." }
```

| Tag | Episode | Lesson page | Lab page |
| --- | --- | --- | --- |
| none | spoken | shown | no |
| `figure` | left out | shown | shown beside its figure |
| `only` | spoken | hidden | no |
| `spoken` | spoken | shown | no (checked by hand, though it names the screen) |

`say` speaks other words in place of a paragraph. A figure block can take
`"lab": false` to stay off the lab page; a lesson `"audio": false` has no
episode. Digression footnotes are spoken as asides, which the app opens with
a short sound; technical notes are not. `lessonShapeProblems` checks all of it.

Inside the app only (`nativeApp()` finds the injected `coursesNative`
object), cards and the lesson's top line get Listen and + Playlist, a heard
lesson a headphones mark and its Lab link, and the course home a bar with the
labs waiting and Add the course to the playlist. What was heard is kept once
for the site (`listening`, key `didactics.listening`); a heard lesson counts
as met for a later lesson's "Better after" advice, and leaves the lab queue
once it is done. On the plain web nothing of this is drawn and the key is
never written, so a course looks and works exactly as before.

### Progress on two devices

Progress lives in the browser, with no accounts. Settings shows a progress
code (`progress-code`): which lessons are done, in about a dozen letters, such
as `7KQ4-M2X0-9`, with Copy code and Copy link. Typed into Settings on another
device, or opened there as a link (`#/progress/<code>`, `progressLinkView`,
which asks before it changes anything), it marks those lessons done there too.
A code only adds; scores, places kept and review cards travel in the saved
file. The code is a bit per lesson over the course's lesson ids sorted (the
`coming` ones too, so writing a lesson leaves codes as they were), in
Crockford base 32, after two letters of check, so a typo or a code from a
version with other lessons is refused rather than marking the wrong ones.
`defineCourse` wires it up; a Settings of the course's own passes
`code: { lessons, link }` to `settingsView`.

Give a branch a `prefix` and its lessons are named like course codes, P1, P2,
P3, instead of carrying on the trunk's numbers: `lessonCodes(lessons,
branches)` returns each lesson's code, to set as its `code` (shown in its dot
and, on a `Lesson`, in the lesson's header).

```ts
const branches: TreeBranch[] = [
  { id: 'pedals', title: 'Guitar pedals', promise: 'Inside a Fuzz Face', from: 'amps', color: 'var(--sun)', prefix: 'G' },
  { id: 'epilogue', title: 'Afterwards', promise: '', from: 'faults', leaf: true },
];
root.append(treeView({ lessons, branches, save, card: ({ lesson, state }) => myCard(lesson, state), remember: 'myapp.tree' }));
```

A pill shows how many of its lessons are done. The pill holding Next, or a
lesson left part way, starts open; `remember` keeps the others as they were
left on this device. Test the shape with `treeProblems(lessons, branches)`.
Its styles are in kit.css.

Each lesson's node carries `data-lesson="<id>"`, and the dot of a lesson
left part way is filled rose (`is-started`; pass `started` to decide it
yourself). On the card, `lessonGo(href, lessonStatus(save, lesson))` gives
the button: filled peach ▸ Start, filled rose ◐ Continue, or an outline ✓
Again, so the three differ by more than colour; a card with the class
`stand-<status>` gets the same colour down its left edge. A course can set
`--go-started` and `--go-done`. Then keep the reader's place:

```ts
const page = el('div', {}, /* …, */ treeView({ … }));
root.append(page);
return keepPlace(page, 'myapp.home-place'); // the view's teardown
```

`keepPlace` notes which lesson's link was followed and where it sat on the
screen, and on the way back (the back arrow, finishing, the browser's Back,
a reload) puts that lesson at the same height, or scrolls it into view if
the list has moved too far. A lesson reached some other way (Next lesson, a
link from the catalog) notes itself (`noteLesson`), and the list opens at
its card instead. `courseHome` does all of this by itself.

### Layout and theme

The page layout (top bar, `.page` column, buttons, the lesson on paper,
figures, summary, quiz, settings) is all in `kit.css`, and everything a
course would change about it is a custom property with a default there.
Import `kit.css`, then set your own values in a `:root` rule, and add
`@font-face` rules for the fonts you name. Clouds' `src/app/styles/tokens.css`
is a full example.

| Property | What it colours or sets |
| --- | --- |
| `--bg`, `--bg-2` | The page behind everything, and raised parts of it (the menu, chips) |
| `--panel`, `--panel-2` | Cards and fields on the page |
| `--paper`, `--ink`, `--ink-soft` | A lesson's paper and its writing |
| `--text`, `--muted`, `--title` | Writing on the page, quieter writing, the wordmark |
| `--sun`, `--sun-deep`, `--rose`, `--teal` | Accents: links and headings, part numbers, highlights |
| `--good`, `--bad` | Right and wrong answers |
| `--fn-technical`, `--fn-digression` | The two kinds of footnote |
| `--font` | Body text |
| `--display` | The wordmark's subtitle, the menu, labels, tags |
| `--head`, `--head-settings` | Headings, the wordmark and buttons: Fraunces (bundled, soft axis up) unless a course says otherwise |
| `--stripe-1` … `--stripe-4` | The four-colour band under the top bar |
| `--radius` | Card corners |
| `--page-width` | How wide ordinary pages run (720px) |

```css
/* src/styles/tokens.css, imported after didactics/styles/kit.css */
@font-face { font-family: 'Inter'; font-display: swap; src: url('…/inter.woff2') format('woff2'); }
:root {
  --bg: #102027; --bg-2: #1c313a; --paper: #fbf8f1; --ink: #20302f; --sun: #f4b860;
  --font: 'Inter', system-ui, sans-serif; --display: 'Inter', system-ui, sans-serif;
}
```

Fonts are inlined into the one-file build, so name few, and Latin-only
subsets keep the page small.

The top of a lesson is a band in `--bg` with the course's own colours in
every look (like a figure), holding the eyebrow ("Geology · Lesson 4 of 20"),
the title in `--title` and, faint in its corner, the course's icon:
`defineCourse` passes its `title` and `mark` to `lessonView` as `course` and
`mark`. A branch's lesson shades the band with the branch's `color` and puts
the branch's name and glyph on a chip. Under the band come the lede and one
line: the lesson's effort, its number of parts and a small Mark done.

### Reading: text size and look

Every course and the site's catalog share two choices, kept once per site
in `localStorage` under `didactics.reading`: the text size (90% to 150%)
and the look. **Course** is the course's own palette. **Paper** turns the
page light, in the course's own paper, and leaves lessons as they are.
**Night** darkens the page and puts the lesson on dark paper, with the
course's light page text as its ink. Both keep each accent's hue: kit.css
mixes the course's colours with black or white in oklab, which changes
lightness and chroma and leaves hue alone. No course needs a second palette.

- `--reading-scale` on `<html>` multiplies the root font size, so anything
  in rem grows; drawings sized in their SVG viewBox do not.
- `data-look="paper" | "night"` on `<html>` (none for Course). The course's
  values stay on `:root` as `--c-bg`, `--c-ink` and so on, and the looks
  are set on `<body>`, so a part can put the course's own back. Figures
  (`.fig`), heroes and the poster always do: they are drawn for those
  colours, and a colour means the same thing everywhere. At night a figure's
  card is the course's paper, dimmed a little. A part of a course drawn on
  the page in fixed colours can do the same with the `--c-*` names.
- `--on-sun`: the text on a `--sun` fill, `--ink` unless a look changes it.
- The looks apply on screen only; printing uses the course's colours.

`lessonApp` adds `readingBoot()` (didactics/vite), which puts a short
script first in the page's head so the choice is on `<html>` before the
first paint, with no flash of the course's colours at night. A page built
otherwise adds the plugin itself, as the Courses catalog does.

`defineCourse` puts the controls in three places: an "Aa" popover in the
top bar (`appShell`'s `reading`), the same in a lesson's head and floating
top right while the head is tucked away (`lessonView`'s `reading: false`
turns both off), and a Reading section in Settings. With `catalog`, the
popover and the section link to the site's settings page,
`<catalog>#settings`. The pieces, for a page of its own:
`readingButton({ more? })`, `readingControls()`, `readingSection()`,
`useReading()` (apply what is kept and follow other tabs), and
`styles/reading.css` for a page without kit.css.

### Review: spaced repetition, in Anki's shape

`defineCourse` gives every course a Review page. What is on it:

- **Every check question answered.** `check()` tells the lesson each answer
  (`ctx.answered`), and the question becomes a note in its lesson's deck
  ("Clouds::Lesson 03: Fog"), with that answer as its first review: right is
  Good, wrong is Again. A note keeps the question's words and where it came
  from (lesson, block, the check's seed, its place), so the page makes the
  same question again, picture and all. Two questions with the same words
  over different photos need a `key` on their `CheckStep` (the photo's id).
  Lessons finished before a reader's first answer add their checks as new
  cards.
- **The course's flash cards**, from `quiz: { deck }`, a few new ones a day.
  Any object with `{ id, question, options, why }` is a card, with the right
  answer at `options[0]`; `conceptCard` makes one from a hand-written JSON
  card. A card with `after: 'lesson-id'` is dealt only once that lesson is
  passed or skipped. `media: (card) => node | null` puts a picture above it.
- **Figure cards**: each finished lesson's figures that declare a `card`,
  worked on the page itself with fresh readings each time: guess, verdict,
  then Anki's buttons (only Again after a miss; "Show the answer" counts as
  a miss). The review of every course cannot run a course's figures, so it
  leaves these out of its sittings and links to each course's Review page
  with how many wait there; in Anki they are words, with a picture of the
  figure as it starts.

The data is Anki's: notes, cards with a type (new, learning, review,
relearning) and a queue, due times, intervals, ease, reps, lapses, and every
answer in a review log, kept in the save under `review`. FSRS schedules by
default (SM-2 is an option on the page); new cards a day default to 20. The
page's "Download for Anki" writes an .apkg with all of it, pictures
included; Anki keeps each card's schedule when "Import any learning
progress" is ticked, and a later download updates the same notes.

`didactics/srs` works without the rest, for an app that is not a course:

```ts
import { addNote, answer, emptyCollection, ensureDeck, nextCard, Rating, studyQueue } from 'didactics/srs';
let col = ensureDeck(emptyCollection(), 'birds', 'Birds::Songs');
col = addNote(col, 'birds', { id: 'amro', front: 'Whose song?', back: 'American robin' });
const queue = studyQueue(col);                       // learning, then due, new woven in
const next = nextCard(col, queue);                   // a card missed a minute ago comes first
col = answer(col, next!.id, Rating.Good, Date.now(), { took: 3200 });
const bytes = await (await import('didactics/anki')).toApkg(col);   // for Anki
```

### Pictures: where they come from and how they are credited

A course keeps its pictures in `src/data/photos.json`, one record per
picture, written by the pipeline from `tools/photo-picks.json`:

```sh
npx didactics-pictures find courses/fungi            # a contact sheet from tools/photo-search.json
npx didactics-pictures fetch courses/fungi           # download, resize, credit (--all, --prune)
npx didactics-pictures paleoart --out paleoart.json  # Commons' inaccurate-paleoart list, saved
npx didactics-pictures check courses/* --paleoart paleoart.json
npx didactics-pictures migrate courses/*/src/data/photos.json
```

A pick names its picture at one source, and every field the pipeline does
not read (`about`, `genus`, `subject`, `noMirror`) is the course's own and is
carried into the record:

| Source | Pick | Notes |
| --- | --- | --- |
| Wikimedia Commons | `{ "id", "title": "File:…" }` | licence and author read from the file page; its categories too, so a file marked inaccurate paleoart is refused |
| PhyloPic | `{ "id", "phylopic": "<image uuid>" }` | a silhouette, kept as SVG; `"fill": "#552255"` recolours it |
| iNaturalist | `{ "id", "inaturalist": <observation>, "photo"?: <photo id> }` | each photo's own licence; CC BY, CC BY-SA, CC0 only |
| Biodiversity Heritage Library | `{ "id", "bhl": <page id> }` | needs `BHL_API_KEY` to read the book's licence, else give `license` and `author` |
| Smithsonian Open Access | `{ "id", "smithsonian": "<record id>", "media"?: "<ids id>" }` | CC0 media only; `SI_API_KEY` from api.data.gov (DEMO_KEY otherwise) |
| anywhere else | `{ "id", "url", "page", "source", "author", "license" }` | NOAA, USGS, Flickr, an archive: a person read the licence on `page` |

Any pick may add `kind` (default `photo`, or the source's: PhyloPic is a
silhouette, BHL an illustration), `crop: [left, top, width, height]` in
source pixels, and `changes` in plain words. The record says what was done:
`crop` adds "cropped", `fill` "recoloured"; resizing is not listed. The
credit under a picture leads with its kind ("Reconstruction: …") and ends
with the changes, which CC BY and BY-SA ask for.

Paleoart is checked against Commons' reviewers (`Category:Inaccurate
paleoart` and its subcategories, about 3,200 files in November 2026, and the
files tagged `{{Inaccurate paleoart}}`): the fetch refuses such a file, and
`check` flags records on a saved list (`paleoart`), which a course's content
test can read offline with `paleoartFlags`; `check --live` asks Commons
again. Every kind is checked, since a photo of an old museum model misleads
as much as a painting. A picture shown as out of date on purpose (a Crystal
Palace dinosaur in a lesson on changing ideas) carries `"outdated": "<why>"`
on its pick and record, and passes; the lesson must say it is wrong.

`tools/photo-search.json` says where `find` looks: `categories` (Commons,
per key), `sources` (`{ "amanita": { "inaturalist": "Amanita muscaria",
"phylopic": "Amanita", "smithsonian": "fly agaric" } }`), `features`,
`minWidth` and `field`. The sources must be reachable, so the pipeline runs
on a person's own computer: Commons refuses shared cloud machines.

### Tests

```ts
// test/content.test.ts (happy-dom)
import { lessonProblems } from 'didactics/lesson';
expect(lessonProblems(LESSONS, FIGURES)).toEqual([]);   // unknown figures, unknown goals, tasks with no goal
```

Clouds' `test/figures.test.ts` builds every figure in both unit systems and
checks that none of them throws, and that the guess-first figures and checks
come back as they were from what they kept. A gallery of every figure is a
few lines with `galleryPage`, and `?frozen` makes it the same on every load,
so before and after screenshots can be pixel-diffed:

```ts
// tools/gallery/main.ts, loaded by figures.html (served by the dev server only)
import 'didactics/frozen';                     // first, before any figure
import { galleryPage } from 'didactics/gallery';
const g = galleryPage({ figures: FIGURES, lessons: LESSONS, save: emptySave() });
document.getElementById('app')!.append(g.node); // [data-ready] once every figure has drawn
```

---

## Conventions that keep lessons good

- Put each lesson's words in one JSON file, so they can be edited without
  touching code.
- Use one file per lesson for its figures, in lesson order.
- An interactive figure must show cause and effect. If it can't, make it a
  still. When the text describes something the reader can't see, add a
  still that shows it.
- Give each figure one text box of fixed height (`frame(w, h, lines)`), so
  the controls don't move as the readout changes.
- Ask for a guess before unlocking sliders when a figure turns on a single
  threshold.
- Keep colours consistent: a colour means the same thing in every figure and
  in the prose.

## Releasing

1. Make the change here, with a test in `test/`.
2. If `src/vite.ts`, `src/course.ts` or `src/blocks.ts` changed, run
   `npm run build`. Node will not run TypeScript from inside node_modules,
   and those run in Node (an app's vite.config.ts, and the command line), so
   they also ship compiled in `lib/`. A test fails if lib is out of date.
3. `npm run check && npm test`.
4. Bump `version` in package.json (a breaking change to an export bumps the
   minor version while it is 0.x), note the change in CHANGELOG.md, and push
   to main. Tag it too if you like (`git tag v0.2.0 && git push --tags`).
5. In each course, run `npm install github:RobertLitzke/Didactics#<new sha or tag>`,
   then its tests and build.
