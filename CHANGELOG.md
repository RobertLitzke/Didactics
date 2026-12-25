# Changelog

## 0.55.0 (2026-12-25)

From a first-time reader's walk through the site (Rob):

- The gate under a part says what is still to do ("Still to do: Guess, then
  run five years and take the willow apart"), with Show me to scroll up to it,
  in place of "Finish the tasks above to go on".
- A check's end lists the questions missed, each with the pick and the answer,
  and has Try again for a fresh set; the lesson counts the latest run. A score
  under 70% keeps the figure's done mark neutral instead of green.
- A bridge in a lesson tree or on the course map is dashed only while none of
  its lessons is written, as on the catalog's map.
- Back from a lesson reached by Next lesson or a link from outside, the lesson
  list opens at that lesson's card (`noteLesson` in `place`).
- A course's splash poster shows once a session, and not over a link into a
  lesson.
- "Better after Lessons 5, 10 and 13" in place of "Lesson 5 and Lesson 10 and
  Lesson 13". A part of the lesson not reached yet is drawn as to come in the
  wide-screen outline.
- `srs.waitingNow`: cards waiting now, a learning card only once it is due.

## 0.54.0 (2026-12-24)

- `scale-guess` can ask something a reader can judge by eye: put the items in
  order (`guess: { order, ask, ... }`) or compare a hidden bar in words
  (`guess: { item, ask, options, answer }`). Guesses that ask for a number work as before. A `max` keeps
  the axis from giving away the hidden bar.
- A saved `scale-guess` number under a question that has changed form shows
  the bars with no verdict.
- `guessFirst` takes a `version`, so picks saved under older options are
  dropped instead of being read as the new ones.

## 0.53.0 (2026-12-24)

- A plate has no `story` line any more (Rob): only its drawing, its `keep`
  lines and the link back to the lesson.

## 0.52.0 (2026-12-24)

- Field guide plates: a course passes `fieldGuide: { plates }`, its drawings
  by id, and a lesson's JSON gives `plate` (`draw`, `options`, `title`,
  `keep`). A done lesson with a plate shows as a numbered plate with
  the lines worth keeping in place of its summary, and the guide opens with a
  contents of every plate, the ones still to earn as empty frames.
  `plateNumbers`, `PlateDrawing` and the `GuidePlate` type are exported;
  `lessonShapeProblems` checks a plate. Without `plates` nothing changes.

## 0.51.1 (2026-12-24)

- The page menu puts All courses second, under Home, in place of last.

## 0.51.0 (2026-12-23)

- Live charts and maps redrawn to sit beside the courses' new diagrams: a
  quiet grained ground, titles at the left in the heading font, thin lines,
  no words under 11 px on a phone, and palette colors darkened where they
  carry words. Options, goals and saves are unchanged.
- The ground, for the still charts too, now comes from the course's own
  tokens in place of one warm paper. `--sheet` and `--sheet-2` set it exactly.
- `groups`: the columns are back under the text (0.49.0 had moved them above
  the buttons), grow as they fill, and turn into bands across the figure when
  the things are whole sentences.
- `clue-board`: struck names in place of a line across the card, and the
  clues listed by name while the guess is open, so the choices fit the screen.
- `scale-guess`: the hidden bar is a dashed box and its label can be read. In
  every scale a long value wraps in place of running off the edge.
- `timeline-live`: round years under the line, the numbers of close events
  spread apart, and an event once placed is no longer marked wrong.
- `id-key`: the steps to come are drawn as a ladder with the specimen's words
  over it, and a specimen stays in view until the next is asked for.
- `loop`: arrows run round the loop with their words inside it.
- `hotspots` and maps: names move to a side where they cover nothing. Lines on
  a map have a pale edge and stop at the map's; a live map's title is on top.
- `tree`: a short note follows its name at an even space in any font.
- `placeable`: a tap on the drag handle counts, like a tap anywhere else.
- New module `sheet`: `ground`, `deep`.

## 0.50.0 (2026-12-23)

- `charts` (`timeline`, `tree`, `scale`, `plate`) redrawn: warm paper with a
  little grain, larger words for phones, titles in the course's heading font
  at the left. Options are unchanged, so courses need no change.
- A timeline's dots always sit at their true dates, with round years marked
  on its axis. Words that would overlap are moved as little as they can be
  and joined to their dots by lines; a crowded timeline is drawn longer.
- `"key"` on any chart: what its colors mean, in a row under the title.
- Buttons in the accent color inside a figure's controls have dark words
  (`--on-sun`), which were hard to read in white on gold.

## 0.49.0 (2026-12-23)

- A figure's box is redesigned. The drawing runs edge to edge with its
  controls in a dark strip right under it, then the readout and the caption,
  so on a phone the drawing and its sliders fit one screen. Play is a round
  button beside the slider it runs, a slider's track fills up to its value,
  and the sliders of an open guess stay hidden until the guess is made.
  A figure still too tall for the screen keeps its drawing in sight while the
  reader works the controls. Courses need no change.
- `tease` on a lesson: a line or two opening its mystery, shown as "Up next"
  at the end of the lesson before it and under a branch's Start button.

## 0.48.2 (2026-12-21)

- Course home hero (`.course-hero`): the picture grows with a wide window,
  up to 640px tall, so a desktop sees nearly all of a 1440 by 520 drawing
  instead of only its foot, and the title's middle sits 37.5% down the
  picture at every width (it was a fixed 150px up from the foot on a
  desktop, which put it over the scene on a wide screen).
- The hero's title tops out at 5.75rem (was 7rem) and grows with 8vw
  (was 10vw), so a long title no longer spans a laptop's whole picture.

## 0.48.1 (2026-12-19)

- `groups` sort figure: the ask and its buttons now sit right under the
  thing being sorted, with the text box after them and the group columns
  last, so a phone no longer shows empty columns between the thing and the
  choice. The columns are a second drawing; options and saves are unchanged.

## 0.48.0 (2026-12-13)

- Days in a row (`streak`): `streak(days, today?)` counts the days running,
  up to today or yesterday, with a lesson finished; `finishDays` reads them
  from a save's lessons, `localDay` and `dayBefore` handle the days. For the
  progress overview on the Courses front page.
- `finishLesson` writes `finishedAt` as the reader's own calendar day
  (`localDay`) instead of the UTC day. The field keeps its shape, so saves
  need no migration; days written before stay as they were.

## 0.47.0 (2026-12-12)

- The course map (`course-map`): a button in the top bar of a course's home
  page opens a drawer with the whole tree drawn small, trunk as numbered
  stations, branches to the right and bridges dashed to the left, with a
  check for each lesson done, a ring for Next and, only inside the Android
  app, a speaker for a lesson heard. Tapping a lesson scrolls the home page
  to its card and opens its pill. `courseHome` adds it; a home of a course's
  own calls `courseMapButton`. A short course with no branches or bridges
  gets no map. Styles in kit.css (`.cmap`), from the look's
  tokens, with branch colours darkened in Paper.
- `TreeBranch` and `SiteBridge` take `short`, the name on the map;
  `BridgeCourse` takes the `icon` the encyclopedia data already carries.

## 0.46.0 (2026-12-09)

- Pills (`pills` in `figure`, and in `courseKit`): a row of pills, one
  picked, for a choice among a few named things where a slider suggested an
  order. A radio group to a screen reader and the keys (arrow keys, Home,
  End). It is a `Slider` with a hidden range input holding the index, so
  `lock`, `guessFirst` and kept positions work, and a slider it replaces
  keeps its saved place. Styles in kit.css (`.fig-pills`), from the look's
  own tokens.

## 0.45.0 (2026-12-09)

- For the Courses Android app, which reads each lesson as a spoken episode
  and saves the figures for afterwards. Nothing changes on the plain web.
- Audio tags on lesson text (`blocks`): `audio` (`figure`, `only`,
  `spoken`) and `say` on a text block, `lab: false` on a figure, and
  `audio: false` on a lesson, all checked by `lessonShapeProblems`. The
  lesson page hides `only` paragraphs, which no lesson has yet.
- `episode` (also in `lib/` for Node): a lesson's episode script from its
  JSON, and `speechText` for units, ranges, markup and respellings.
- `lessonView` takes `mode: 'lab'`: only the figures, their `figure`
  paragraphs and the check, every part open, and doing every task finishes
  the lesson; `labNext` names the next lab queued. `defineCourse` routes it
  at `/lesson/:id/lab`. `meta` adds to the line under the lede.
- `listening`, the site-wide record of episodes heard and the lab queue;
  `native`, the bridge to the app (null on the web); `listen-ui`, the
  controls drawn only inside the app. `treeStates` and `treeView` take
  `heard`: a heard lesson counts as met for later lessons' advice.

## 0.44.0 (2026-12-05)

- A dial (`dial` in `figure`, and in `courseKit`): a dot dragged round a
  ring, for a direction, a place round an orbit or anything else that comes
  back round, with optional marks (`labels: 'compass'` or a list). It is a
  `Slider` with a hidden range input underneath, so the arrow keys step on
  past the top, a screen reader hears the shown value, and `lock`,
  `guessFirst`, `player` and kept positions work unchanged. Styles in
  kit.css (`.fig-dial`), coloured from the figure's own tokens in every look.

## 0.43.1 (2026-12-05)

- A picked answer always shows its green or red. A phone keeps `:hover` on
  the button just tapped, and the Night (and Paper) hover tint outranked
  `.right` and `.wrong`, so the tapped answer lost its colour until the
  reader touched something else. Hover rules for ghost buttons now skip
  `.right` and `.wrong`, and a test checks every such rule.

## 0.43.0 (2026-12-01)

- Bridges between courses (`bridges`): a short course joining two courses
  forks in each one's tree after the lesson where it is approachable, as a
  dashed pill with a bridge glyph, and says under it how ready the reader is
  here and in the other course ("Dirt: ready", "Geology: better after
  Layers", with a full, half or empty dot), read from that course's save.
  Nothing is locked.
- The build serves them with the encyclopedia (`encyclopedia.bridges`, a
  JSON file), with each course's save key; `defineCourse` draws them, and
  `bridgeForks` gives a home of a course's own the forks by lesson.
- `treeView` takes `forks(trunkLesson)` for more forks after a trunk
  lesson. A new branch kind, `bridge`, and token `--b-bridge`.

## 0.42.0 (2026-11-29)

- A guess can explain itself: `guessFirst` takes `why`, one line per option
  on why it is right or wrong, and `Choices.mark(answer, why)` shows the
  pick's line under the verdict and, for a wrong pick, the answer's line
  too. `verdict(right, text, why)` takes the same lines.

## 0.41.1 (2026-11-28)

- The end of a part is tighter: once its tasks are done, the line above
  Continue ("Done. On to the next part.", "Check done.") goes, as the
  enabled button says it. "Finish the tasks above to go on." still shows
  while tasks wait. Less space around the button and under the paper.

## 0.41.0 (2026-11-28)

- A new top for every lesson: a band in the course's colour, rounded at the
  bottom, with the eyebrow (now naming the course, with `course` from
  `defineCourse`'s title), the title, and the course's icon faint in the
  corner (`mark`). It keeps the course's colours in Paper, and sits a step
  lighter than the page at Night. The title no longer runs under the Aa
  button.
- A branch's lesson shades its band with the branch colour and names the
  branch on a chip, with its kind's glyph.
- Under the lede, one quiet line: "~19 min · 3 labs · 7 parts" and a small
  Mark done (or Mark not done) that asks once before it acts. The Mark as
  done button with its explanation, and the footnote legend, are gone from
  the top; a note's popup already names its kind.
- Branch kinds (`tree`): `kind` on `TreeBranch` (`local`, `people`,
  `hands-on`, `further`), `BRANCH_KINDS`, `branchGlyph`,
  `branchKindProblems`, and the shades `--b-sound` … `--b-sand` in kit.css.
  The kind's glyph shows on the branch's pill and leaf title.
- Night keeps a course's hue on its dark surfaces but caps their colour
  (oklch chroma 0.05 to 0.06, where the browser supports relative colours),
  so a saturated course colour no longer makes a red or purple night page.

## 0.40.1 (2026-11-27)

- Docs only: a lesson's summary is now three or four takeaways (two to
  five), not five to ten (Rob, 27 Nov). README, the lesson type's comment,
  the export brief in `course` and the new-lesson skill say so.
- The effort badge on a lesson card sits under Mark done, in the card's
  right column, so it adds no height to the card (this shipped as a
  mislabelled 0.38.1 between 0.40.0 and 0.40.1).

## 0.40.0 (2026-11-27)

- Reading controls for every course (`reading`): the text size, 90% to
  150%, and the look, Course (the course's own colours), Paper (light
  pages) or Night (dark pages and dark paper). Kept once per site, so a
  choice holds in every course and the catalog, and follows into open tabs.
  Paper and Night are derived in kit.css from each course's own tokens,
  keeping every accent's hue; figures, heroes and the poster keep the
  course's colours in every look. On screen only: print is unchanged.
- An "Aa" popover in the top bar (`appShell` `reading`) and in a lesson's
  head, and a Reading section at the top of Settings (`settingsView`
  `reading`), linking to the site's settings page with `catalog`.
- `readingBoot()` in didactics/vite, added by `lessonApp`, sets the choice
  on `<html>` before the first paint. `styles/reading.css` styles the
  controls for a page without kit.css.
- kit.css: the root font size is multiplied by `--reading-scale` and the
  body is 1rem; `--on-sun` colours text on a `--sun` fill (buttons, the
  next lesson's dot, the release tag). A tinted word in a lesson is
  `--tint` as well as its colour.

## 0.39.0 (2026-11-27)

- A field guide in every course (`field-guide`): a page at /field-guide,
  in the menu before the encyclopedia and Review, with the summary of every
  lesson done, grouped by trunk and branch, that prints or saves as a PDF
  in black on white. A figure joins it when its block says `"guide": true`.
  On in `defineCourse` by default; `fieldGuide: false` turns it off, and
  `fieldGuideBody` puts it inside a page of the course's own.
- `DiagramBlock` gains `guide?`; `lessonShapeProblems` refuses it on a quiz.

## 0.38.0 (2026-11-27)

- Effort badges: new modules `effort` (no DOM, also in `lib/` for Node) and
  `effort-badge`. A lesson's minutes are estimated per part from its JSON
  (words at 180 a minute, 2 minutes a live figure, half a still, 2 a quiz)
  with its count of labs, and shown as "~14 min · 3 labs", or "~6 min left"
  from the part a reader left it at. `courseHome` puts the badge on every
  lesson card not done.

## 0.37.1 (2026-11-27)

- The top bar keeps the page menu whole on a phone: a long course title
  wraps and a long subtitle trails off, where before the menu's name
  (Encyclopedia, Settings) ran off the right edge.

## 0.37.0 (2026-11-27)

- The encyclopedia works for a course with no file of its own: the course
  gets an entry from its course.json (`readEncyclopedia` now reads
  `subtitle` and `summary`), and its terms (technical footnotes, glossary
  `entries`, and the new `encyclopedia.terms` option of `defineCourse`) join
  it as entries of the new kind `term`, so its page lists them instead of
  "No entries yet". Every course on the site has an entry now, so the list
  shows each course. New exports `courseEntry` and `termEntries`; `EntryKind`
  gains `term` (breaking for a course with a record over every kind).

## 0.36.2 (2026-11-27)

- A done lesson inside a branch with a `color` shows that colour on its dot,
  its card's left edge and its Again button, in place of the trunk's teal.
  The fork carries a `tree-tinted` class; a branch with no colour is unchanged.

## 0.36.1 (2026-11-27)

- The `groups` sorter wraps a long thing's name on its card and in its
  column, so a course can sort whole sentences without the text running off
  the figure on a phone.

## 0.36.0 (2026-11-27)

- The radio is gone: the `radio` and `slip` modules, `lessonView`'s and
  `settingsView`'s `radio` options, `ctx.radio` and the radio-framed check,
  `RadioProgress`, the `radio` option of `emptyProgress` and `courseStore`,
  the slip's styles and `--type`. Clouds, the only course with talks, no
  longer has them (breaking for a course that passed `radio`).
  `migrateProgress` drops `talk`, `introSeen` and `heard` from an older save
  and keeps the rest of it.

## 0.35.0 (2026-11-27)

- No lesson is locked any more. `needs` is advice, like `betterAfter`: a
  lesson with unmet needs is `soft`, opens, and its card says "Better after
  ...". The `locked` tree state is gone (breaking for a course that tested
  for it). Next is still the first trunk lesson whose needs are passed.
- Mark done and Mark not done: `markDone` and `markNotDone` in `progress`,
  `markToggle` and `doneLine` in `status`. `courseHome` puts the button on
  every card in place of Skip; a lesson has one under its lede, and each
  part's waiting Continue offers "or mark the whole lesson done".
- A progress code to carry which lessons are done to another device without
  accounts (`progress-code`): Settings shows it with Copy code and Copy link,
  takes another device's code, and `#/progress/<code>` opens a page that
  asks before marking them done. A code only adds.

## 0.34.0 (2026-11-27)

- The update banner's icon is now Rob's circling arrows on a navy tile, a
  small WebP inlined as a data URL (`UPDATE_ICON` in `update-icon`), in
  place of the drawn up arrow. A course can still pass its own `icon`.

## 0.33.0 (2026-11-26)

- The page menu ends with the version: the course's release and its build
  (commit and build time, in the reader's time zone), with a Check for
  updates button that looks for a new deploy now and reloads onto it.
  `versionFoot` and `menuFoot` in `shell`, `checkForUpdates` in `update`,
  `buildStamp` in `vite`, whose `lessonApp` now defines `__APP_BUILD__`.

## 0.32.0 (2026-11-10)

- A figure's readout box no longer jumps: `--lines` is still the starting
  height, but the box now stays as tall as the longest text it has shown
  (until the column changes width), so the controls and text below a live
  figure stay put on a phone, where the same words take more lines.

## 0.31.0 (2026-11-08)

- A lesson ends with Next lesson beside Back to the lessons, and with a
  "Start the X branch" button for each branch that forks off it, all stacked
  so they fit a phone. `onward(lessons, branches, id, save)` in `tree` says
  where each goes; `lessonView` takes `branches` and `lessonPath` for it, and
  `defineCourse` passes them. The same buttons end a lesson opened again.

## 0.30.0 (2026-11-08)

- Maps draw lakes: `"lakes": [{ "lon", "lat" }]` on a `map` or `map-live`
  fills each lake from a point on its water, and `lakeMask` gives the same
  cells to a figure (pass them to `paintRelief` as `wet`). One `water` level
  could not show Lake Neuchâtel (429 m) beside Lake Geneva (372 m) without
  flooding the valleys around the lower lake.

## 0.29.3 (2026-11-08)

- The footnote legend is shorter: "Tap for note: 1 A hidden technical term
  2 A side trip". It stays on one line down to a 320px phone (smaller type
  on narrow screens, no wrapping).

## 0.29.2 (2026-11-07)

- `guessFirst` hides the controls passed as `buttons` until the guess is in
  (it used to leave them showing, disabled, where they read as more guess
  chips).
- The locked "Your guess" chip wraps instead of pushing a phone page wider.
- `regroup` hides its view buttons until the guess is in, labels them
  "Group:", and says which view to tap next until every view is seen.

## 0.29.1 (2026-11-07)

- `clue-board` is worked one step at a time, after Rob found it hard to see
  how to use: the steps (guess, show the clues, what is left) are marked
  across the top; the guess asks the reader to tap an idea and lock it in,
  and marks the guessed card; then a single button names and shows the next
  clue, its row opens in the list with what it rules out, the ideas it rules
  out are crossed with the clue's number, and the text box says what changed
  and how many clues are left. Clues not yet shown are dashed rows. A last
  button starts the clues again. Saves from 0.29.0 still load (a kept list of
  clues on counts as that many shown).

## 0.29.0 (2026-11-06)

Three more live charts from JSON, and a second kind of key (README "Live
charts from JSON"):

- `clue-board`: a mystery's ideas as cards and the clues under them; each
  clue, turned on in any order, crosses out the ideas it rules out and says
  which clue did it. `guess` asks for the survivor first.
- `loop`: stages round a cycle with the way each becomes the next beside its
  arrow. Tap or Next to go round (`round`), or build the loop arrow by arrow
  (`next`), each pick marked right or wrong.
- `regroup`: the same things as two or more trees, switched with buttons
  (`switched`), each leaf in one colour throughout; `follow` keeps one leaf
  and its closest kin bold, and `guess` asks first.
- `id-key` takes `features` and `taxa` in place of `root`: a key entered
  anywhere, ticking features in any order until one candidate is left, with
  or without `specimens` to key out.

## 0.28.3 (2026-11-06)

- Live charts credit every picture they show: both pictures of a `compare`
  wipe, the picture at the current step, and the picture on top in `groups`
  and `id-key`, each with its credit line (`credit(p)`) under the drawing.

## 0.28.2 (2026-11-06)

Picture sources, tried against the live services:

- PhyloPic search asks for the current build first: the API refuses `page`
  and `embed_items` without `build` (it answered 400 to every search).
- Smithsonian search asks for 1000 rows. The index marks many NMNH records
  as having images that the API withholds, so a short page could hold none
  that are open ("trilobite": 2 of 1000). A Smithsonian picture now carries
  its width and height, read from the media and scaled to the width asked for.

## 0.28.1 (2026-11-06)

- `groups`: an item may carry a `"clue"`, shown with its name while it waits
  to be sorted, for things sorted by a description rather than a picture.
- `id-key`: specimens with no picture are "described below"; a walk to the
  wrong name says "not this one".
- `groups` picks are chips, as other figures' choices are; `timeline-live`
  names the current year above the line, clear of the end dates.
- `liveCharts` takes a course's own photo type (`liveCharts<P>`), so
  `photos: { find: photoById, src: (p) => asset(p.file) }` type-checks.

## 0.28.0 (2026-11-06)

- `live-charts` (new): live figures set up from a block's options with no
  course code. `liveCharts({ palette, asset, photos })` gives `hotspots`
  (tap the parts of a picture, or find each by name), `compare` (wipe
  between two pictures of one view, or step through several with Play, with
  an optional guess first), `timeline-live` (play through time, or tap the
  events into order), `scale-guess` (pick a hidden bar's size before it is
  drawn), `groups` (sort things into groups, each ticked or crossed),
  `id-key` (walk a key of paired choices to a name, keying out specimens)
  and the quiz `id-drill` (name each picture; answers join the review deck
  as the end check's do). A picture is a library `"photo"` id, credited
  from its record, or an `"image"` path. Each checks its options for
  `lessonProblems` and keeps its state for a reader who comes back.
- `maps`: `maps()` also gives `map-live`: spots to tap, a water level to
  raise (`flood`) or `stages` to play through, over a relief.
- `charts` exports the helpers the live charts share (`kit`, `drawScale`,
  `sayValue`, `sayWhen`, the option checks).
- `didactics-course new` puts the live charts in a new course's figures.
- Nothing in a save changes: the new figures keep their state under their
  own block keys.

## 0.27.0 (2026-11-06)

- `pictures` (new): the picture record with no DOM. A photo is one kind of
  picture: records carry `kind` (photo, painting, illustration, diagram,
  map, silhouette, reconstruction, scan) and optional `changes` (cropped,
  recoloured, ...). `pictureProblems` requires a kind; `migratePicture`
  gives old records one (and turns a `crop` into "cropped"). `licenceFrom`
  reads Commons' names, CC URLs and iNaturalist's codes. `paleoartFlags`
  checks records against a saved list of Commons' inaccurate paleoart.
- `photos`: `Photo` is `Picture`; `LICENSES` and the checks come from
  `pictures`. `credit` leads with the kind and ends with the changes;
  the Credits page says them too. **A course's records need `kind`**: run
  `didactics-pictures migrate src/data/photos.json`.
- `picture-sources` and `picture-tools` (new, Node), and
  `bin/didactics-pictures.mjs`: the pipeline that was copied into the
  courses, now with PhyloPic, iNaturalist, BHL and Smithsonian Open Access
  beside Commons and direct links; `find`, `fetch`, `paleoart`, `check`,
  `migrate`. sharp is an optional peer dependency, for `fetch`.

## 0.26.0 (2026-11-04)

- `release` (new): a course's version and stage, beta or released.
  `defineCourse({ release })` shows a beta slip under the welcome on the
  default home page (what beta means, and the version) and puts the version
  and the latest notes at the top of Settings' About. `releaseSlip` is the
  slip for a home of a course's own; `releaseProblems` checks a release.
  Nothing in a save changes.

## 0.25.0 (2026-11-03)

- A lesson's resume keeps `seen`, when the reader was last in it (ms), set
  each time the place is saved. The site catalog reads it to offer the
  latest lesson to continue. Older saves have none and are read as before.

## 0.24.0 (2026-11-03)

- `globe` (new): a sphere to draw on, for the Earth, the Moon or a planet.
  An orthographic view from any side, shapes clipped at the limb and closed
  along it, night drawn from a sun direction in flat twilight bands, a relief
  or picture wrapped on by `raster`, arrows along great circles, and
  `cutOpen`, which takes an octant out to show the shells inside. `dragGlobe`
  turns it by hand and moves handles on it (the ends of a section line).
- `cutaway` (new): a cross-section of the Earth under a line, built the way a
  geologist sketches one from a map: real heights along the line, crust by
  height (with an Airy root under high ground), sea-floor age from depth
  (GDH1) and plate thickness from age, slabs going down under the higher side
  at each trench at a dip the course gives (shallower where the cut crosses
  at a slant), volcanoes where the slab is 100 km down. `drawSection` draws
  it true to scale across and down, or as the whole face of a cut through
  the centre.

## 0.23.0 (2026-11-03)

- `defineCourse` takes `hero`, a picture across the top of the default home
  page: the title and subtitle sit over its upper half in the heading face
  with a hard shadow, and the welcome becomes a card over its foot
  (kit.css `.course-hero`; a course sets `--hero-text` and `--hero-shadow`).

## 0.22.1 (2026-11-03)

- `styles/plain-type.css` follows the 0.21.0 retheme: buttons and the
  wordmark keep kit.css's Fraunces, as in every course; only headings, labels
  and tags are set in the course's own faces.

## 0.22.0 (2026-11-03)

Less for a course to carry: the shared parts of every course's kit, styles,
photos and offline saving move here, and two old pieces retire. Saves are
read as before; nothing a reader has done is lost.

- `kit` (new): `courseKit(COL)` gives a course its `slider` (colour by
  palette key, positional or options form), `prose` and `tint`, in place of
  the kit.ts every course copied. `didactics-course new` writes it that way.
- `photos`: `photoFigure(photo, src, options)`, the picture over its credit,
  and `stillPhoto({ find, src })`, the figure a lesson's JSON names a photo
  in by id, in place of each course's copy.
- `styles/kit.css` now has a course's own home page (`.hero`, `.hero-text`,
  `.letter`, `.lesson-board`, `.lesson-n`, `.ref-card` with `--stripe`),
  photos with their credit (`.photo`, `.credit`, `--photo-aspect`) and the
  figure extras courses shared (`.fig-hint`, `.chip-label`, `.detective`);
  new `styles/plain-type.css`, the skin for a course set in a text face.
- `offline`: on a site of several courses the worker precaches the pages
  only (`vite` `courseFilesRoute` caches a course's photos, maps and data as
  they are fetched); a course's large files are saved all at once on
  request. `offlineFiles` reads the build's `offline.json` (`vite`
  `offlineList`, written and precached for any `precache`), `saveForOffline`
  fetches the list into the `course-files` cache, `forgetOffline` empties it,
  and `savedCount` counts both caches. Settings' Offline section has the
  Save and Remove buttons with a progress bar; a course asks for it with
  `offline: { noun }`, nothing more to plumb.
- `app`: `save: { key }` and `text: { key }` keep a course on the storage
  keys it has always used when they differ from its id, so the old courses
  can drop their store and course modules without anyone losing progress;
  `textPieces: { modules }` makes the per-lesson text pieces.
- `didactics/course` resolves to the built `lib/course.js` under Node (a
  tool script can import `formatJson`); in a bundler it is the source as before.
- `course`: `lessonPieces({ lessons, figures, modules })`.
- `figure`: every figure is `role="img"` named by its caption; `animate` and
  `player` run at two frames a second under `prefers-reduced-motion`
  (`reducedMotion`, `nextFrame`).
- Retired: the lesson `journal` (the field is dropped from saves on load;
  `finishLesson` takes no journal) and the Leitner quiz (`quiz-view` is gone;
  `quiz` keeps `Card` and `conceptCard`; a save's old `quiz` places still
  seed the review deck through `fromLeitner`).
- `course`: `formatJson` keeps a flat value's spacing (`{"type": "text"}` or
  `{"type":"text"}` come back as written), so a tool that rewrites a lesson
  file leaves no layout churn.
- Retired `encyclopedia.activeEncyclopedia`, which nothing read.
- Tests for `store`, `router`, `settings`, `offline` and `photos`.

## 0.21.1 (2026-11-03)

- The wordmark's title sits a little higher and its subtitle a little lower (line-height 0.9, a 5 px gap).

## 0.21.0 (2026-11-03)

A light retheme to match the painted course icons.

- Headings, the wordmark and buttons are set in Fraunces (bundled, Latin
  only, soft axis up), a chunky soft serif, in sentence case: new tokens
  `--head` and `--head-settings`. `--display` still sets the wordmark's
  subtitle, the menu, labels, tags and the poster lettering.
- A four-colour band (`--stripe-1` … `--stripe-4`: orange, mustard, teal,
  ink) runs under the top bar.
- Buttons have 10 px corners, a hard offset shadow and bigger type
  (`.btn-big` 1.3rem).

## 0.20.0 (2026-11-03)

An encyclopedia for a site of courses.

- `encyclopedia`: entries on ideas, people, places and things, kept once for
  the whole site in a JSON file per course, and a page per course that is
  its one-page glossary (key people, ideas, things and reference tables).
  `encyclopediaView` lists them (search; People, Ideas, Places and things,
  Courses; this course or all) beside the open entry from 960px, one or the
  other on a phone, with a trail of the entries just visited. An entry shows
  its line, text, why it matters, connected entries (its own list and every
  entry that links to it), lessons in any course, and its Wikipedia article
  in a new tab. `encyclopediaProblems`, `entryLinkProblems` for tests.
- `lesson`: `prose` turns `[[words]]` and `[[words|@id]]` into a link to an
  entry, which opens a card beside the words; links also work inside bold and
  italic. Colour markup (`[[words|key]]`) is unchanged.
- `app`: `defineCourse({ encyclopedia: { data, course } })` adds the pages
  and menu item and puts the course's file into Settings' course download.
- `glossary`, `footnote`: a glossary term or technical note whose term has an
  entry links to it (`glossaryMore`, `footnoteMore`); `openPopover` is the
  popup notes use, for any small card beside a word.
- `vite`: `lessonApp({ encyclopedia: { dir, courses } })` serves
  `virtual:didactics/encyclopedia` (`encyclopediaModule`, `readEncyclopedia`).
- `didactics-course import --map <prefix>=<folder>/` writes files kept
  outside the course (the encyclopedia) back where they live.

## 0.19.0 (2026-11-03)

The lesson list keeps its place, and says at a glance what is done.

- `place` (new): `keepPlace(root, key)` brings a home page back scrolled
  where it was left, after leaving or finishing a lesson, the browser's Back
  or a reload (sessionStorage): the lesson whose link was followed comes back
  at the same height on the screen, or else the old scroll offset.
  `courseHome` uses it.
- `status` (new): `lessonStatus` (new, started, done), `progressLine` and
  `lessonGo`, the lesson's button: peach ▸ Start, rose ◐ Continue, outlined
  ✓ Again. Cards with `stand-<status>` get a matching left edge.
- `tree`: nodes carry `data-lesson`; a lesson left part way gets `is-started`
  (a rose dot) and its branch's pill starts open. Option `started`.
- `app`: `courseHome` cards use `lessonGo` and say how far a started lesson
  got.
- `router`: sets `history.scrollRestoration` to manual, so the browser no
  longer fights the views over where the page is scrolled.

## 0.18.0 (2026-11-02)

Desktop layout: the room either side of a lesson on a wide screen is used.

- `footnote`: `sideNotes(scope, signal)`. From 1180px wide
  (`SIDE_NOTES_FROM`) every note of a lesson sits in the right-hand margin,
  level with its marker's line and pushed down when the one above runs long;
  clicking a marker outlines its note (scrolling to it if need be) instead of
  opening the popup, and hovering either lights the other. It keeps up as
  parts open, figures change height and the window is resized. Narrower
  screens keep the popup. `lessonView` turns it on for every lesson.
- `lesson`: from 1180px, the lesson's parts are listed in the left margin,
  the one being read lit, those opened so far a click away, the rest greyed.
- Styles: from 1360px the radio slip stands in the left margin, off the
  text, and its reopen button moves to the left too.
- `shell`: `pageMenu` also returns `tabs`, the pages as a row of links;
  `appShell` puts them beside the dropdown, and from 960px kit.css shows the
  tabs instead of the dropdown.

## 0.17.2 (2026-11-02)

- Styles: answer buttons in a lesson's check, the quiz and review cards
  (`.answer-list .btn`) use the reader's type at normal weight, in sentence
  case, with a 10px corner instead of the pill's round ends.

## 0.17.1 (2026-11-01)

- `maps`: `mapKey(items)`, the map chart's key on its own, for a figure
  that draws its own map. The key, credit and note styles now apply to any
  map, not only the map chart's.

## 0.17.0 (2026-11-01)

- `figure`: `player(slider, ctx, { seconds?, onEnd? })`, a Play / Pause /
  Play again button that runs a time slider from where it stands to its end
  in `seconds` (default 12), through the slider's own `onInput`. A hand on
  the slider pauses it; a locked slider (guess first) locks it; closing the
  lesson stops it. Taken from Geology lesson 5's roots figure.

## 0.16.1 (2026-11-01)

- `lesson`: in a lesson without a picture on top, the first line of the
  title block moves over to make room for the round back button that
  stands in for the tucked-away bar (0.15.1).

## 0.16.0 (2026-11-01)

Zones on a map:

- `maps`: the `map` chart takes `areas` (filled regions through places,
  `color`, `opacity`), drawn under its lines and labels and clipped to the
  map's edges, and `key` (swatches and words under the map). `mapAreas` does
  the drawing for a course's own map figure. Both are checked with the rest
  of the options.

## 0.15.1 (2026-11-01)

- `lesson`: the bar at the top of a lesson no longer repeats the big title
  at the start. It floats over the page, tucked up out of sight but for its
  progress line, and slides in once the title has scrolled up under it; a
  small round back button stands in for it meanwhile. Lessons without a
  picture on top get room for the status bar (`.lesson.no-hero`).

## 0.15.0 (2026-11-01)

Predictions marked plainly, and live figures as flash cards:

- `figure`: `choices().mark(answer)` turns the pick green with a tick or red
  with a cross, rings the right option when the pick was not it, and adds a
  verdict line; a frozen pick stands out as "Your guess". `verdict(right,
  text)` and `showVerdict(t, where, right, text)` do the same for a guess put
  on the drawing. `guessFirst` moves here from the courses, with `answer`
  (a number or a function) and `reveal: 'lock' | 'done'`.
- Flash cards from figures: `FigureSpec.card` / `FigureFactory.card`
  (`{ front, back, goal? }`), `FigureContext.card` and `Task.card` (`{ seed,
  verdict }`), `startRng(t)`, `tellCard(t, right)`. `rng`: `between`,
  `oneOf`, `jitter`.
- `review`: `FigureSource`, `fillFigureCards`, `figureFor`,
  `figureCardBlocks`, `figureCardProblems`, `isFigureNote`. The review page
  adds each finished lesson's figure cards and asks them with the figure
  itself (`figureCard` in `review-view`); the Anki download gives them a
  picture of the figure. `review-all` leaves them out of its sittings
  (`askableHere`, `figuresWaiting`) and links to the courses that have them.
- `lesson`: `lessonProblems` reports a card goal its figure does not know.

## 0.14.0 (2026-11-01)

The log at a lesson's end becomes its summary:

- `lesson`: `Lesson.summary` (five to ten main points, with text markup)
  replaces `learned` and `next`. After the check, "Finish the lesson" saves
  the lesson as done and shows the summary in a dark box (`.summary`) with
  the check's score and a "Back to the lessons" button. No name, no
  signature, no handwriting: the ruled `.logbook` card, `input.sign` and the
  `--hand` property are gone.
- A finished lesson opened again shows its summary at the top, under the
  title, then every part with no Continue or Finish buttons. Its figures get
  `t.restored` and their own `t.kept`, and their sliders are put back:
  `finishLesson` now keeps a finished lesson's sliders and kept figure state
  (its place is still dropped), so guess-first figures reopen with their
  guess made and their controls free.
- `course`: `upgradeSummary(raw)` reads a lesson with `learned`/`next` as one
  with `summary`; `readCourse` applies it, so course files and edits saved
  before this load as they were, and `upgradeLesson` (and `didactics-course
  upgrade`) include it. `lessonShapeProblems` checks `summary` is a list of
  text. The course file's how-to says what the summary is.
- Breaking: lesson files and `Lesson` objects need `summary` in place of
  `learned` and `next`.

## 0.13.0 (2026-10-31)

Review across every course on a site:

- `review-all`: `allCoursesReview({ courses })`, a page for a site's catalog
  that reads each course's save, deals their due cards in one sitting (each
  course's own queue and limits, a missed card back first, whichever course),
  shows each card in its course's colours (`theme`), writes each answer back
  into its course's save, and downloads one .apkg of every course.
  `readCollections`, `writeCollection`. Its look is
  `didactics/styles/review-all.css`, for a page without kit.css.
- `srs`: `mergeCollections` (ids under each collection's key, guids kept);
  a note's `image` (its photo's address) and `drawing`, so a card can be shown
  away from the course that made it.
- `check`: an answer passes on its photo's address (`imageOf`); the review page
  notes it for cards made before.
- `review-view`: `noteCard`, one card being asked, shared by both pages; a
  link to the review of all courses when the course has a `catalog`.
- `store`: a save changed by another page of the site is read again.

## 0.12.0 (2026-10-31)

Spaced repetition in Anki's shape, and a review page in every course:

- `srs`: a collection of decks, notes (basic, or multiple choice), cards
  (type new/learning/review/relearning, queue, due, interval, ease, reps,
  lapses, (re)learning step, FSRS stability and difficulty) and a review log,
  as plain data and pure functions. Two schedulers, as Anki runs them:
  `fsrs()` (ts-fsrs, the default) and `sm2()`, with learning and relearning
  steps, fuzz, leeches, daily limits and a day that starts at 4 am. The study
  queue comes from Syrinx: due cards most overdue first, new ones woven
  through at a share of the sitting, and, once nothing is due, the cards
  nearest to being forgotten (`reviewAhead`).
- `anki`: `toApkg` writes the collection as an .apkg (schema 11) with the
  cards' schedules, FSRS memory, the review log and pictures; checked by
  importing into Anki 26.9. `sqlite`: the SQLite file writer it uses.
- `review` and `review-view`: every check question a reader answers is kept
  in a deck per lesson, with the answer as its first review; lessons finished
  earlier add their checks as new cards; the course's quiz deck joins a few
  new cards a day, and cards from the old Leitner quiz keep their place.
- `app`: `defineCourse` adds the review page at /review (`review: false` for
  none). Breaking: there is no separate quiz page any more; `quiz: { deck }`
  feeds the review page (its `blurb` is no longer shown; `review: { blurb }` sets the page's), /quiz opens it, and a `menu` naming '/quiz' shows
  Review there. A menu without either gets Review before Settings.
- `check`: a `CheckStep` may carry a `key`, to tell apart questions with the
  same words over different pictures. `FigureContext.answered` and
  `LessonViewOptions.answered` pass each answer on. `Progress.review` holds
  the collection.

## 0.11.0 (2026-10-31)

Maps of real places, as the background of a figure:

- `maps`: a relief (a grid of heights made ahead of time, shipped as a
  Terrarium PNG and a JSON file saying where it lies and where it came from)
  drawn as a shaded map. `loadRelief`, `mapView` (a canvas with an SVG on top,
  400 units wide), `paintRelief` with the sun, height exaggeration, a water
  level and a colour per cell as parameters, `hillshade`, `profile` (heights
  along a line), `outcrops` (where a tilted stack of layers meets the
  ground), `mapLabels`, `mapLines`, `scaleBar`. The reliefs are made by a
  script in the course's repository (the monorepo's `tools/geo/relief.mjs`).
- `maps({ palette, asset })` gives the `map` chart: a still map from a block's
  options alone (relief, sun, water, labels, lines), with the heights' credit
  under it.
- A map block's `scale: "right"` puts the scale bar in the bottom-right corner, to keep it off a label.

## 0.10.0 (2026-10-31)

Several courses on one site, each in a folder under a catalog page:

- `app`: `defineCourse({ catalog: { href: '../' } })` ends the page menu with
  an "All courses" link (`label` to rename it) to the site's catalog. The
  one-file copy links to the catalog on the live site (`site`).
- `shell`: a `NavLink` may carry `href`, a page outside the app; it is never
  marked as the current page, and is set apart at the foot of the menu.
- `vite`: `lessonApp({ inSite: true })` for a course in a folder of a site
  whose own build writes the one service worker and manifest: the page
  registers `../sw.js` with the site's root as its scope and links
  `../manifest.webmanifest`.
- `offline`: `savedCount(folder)` counts files under the folder next to the
  page, so courses sharing one service worker each count their own photos.

## 0.9.1 (2026-10-31)

- `scaffold`: a new course's `src/figures/index.ts` includes the charts
  (`...charts({ palette: COL })`), so its lessons can use timeline, tree,
  scale and plate from the start.
- `charts`: a scale's labels are in ink unless `bold`, which puts them in
  their bar's colour, so pale bars keep readable labels.

## 0.9.0 (2026-10-31)

A course without the boilerplate:

- `app` (new): `defineCourse({ id, title, lessons, figures, prose, ... })`
  boots the whole app in one call: the save and its store, the top bar and
  page menu, a home page with the lesson tree (`courseHome`), the lesson
  player, Settings (one-file link, offline count, course text and its
  pieces), and optionally a quiz, a glossary and Credits, plus the course's
  own `pages`, the update banner and the dev overflow strip. Storage keys and
  file names come from `id`. Also `courseStore`.
- `scaffold` (new, Node only) and `didactics-course new <folder> --title T`:
  a new course that installs, tests, builds and deploys as written, pinned to
  the Didactics commit the command came from.
- `styles/kit.css`: `.lesson-card` and `.lesson-actions` for the default home
  page.

## 0.8.0 (2026-10-31)

Figures a lesson sets up in its JSON, with no code in the course:

- `charts` (new): `charts({ palette?, asset? })` gives four stills drawn
  from a block's `options`: `timeline` (events and spans, by time or evenly
  spaced), `tree` (an outline, or downward for up to 6 leaves), `scale` (bars,
  linear or log, lengths in the reader's units) and `plate` (an image with
  labels and leader lines in its margins). Each checks its options, so
  `lessonProblems` names a bad one. Their words live in the lesson file, so
  the course file carries them, and its how-to says they are there to edit.
- `figure`: `FigureFactory.each`, set on charts: the gallery shows every
  block that uses such a figure, not just the first.

## 0.7.0 (2026-10-30)

Downloading the course a piece at a time:

- `course-view`: `courseSection({ …, pieces?, allLabel? })`. With pieces
  (such as one per lesson) Settings shows a menu, "All" first, and one
  Download button for what is picked. `pieceFileName(fileName, piece)`.
- `course`: `CoursePiece { label, files, code?, fileName? }`;
  `CourseEdits.file(piece?)` and `pieceOf(file, piece)` give only its JSON
  files and code tables, with `"part"` set to its label.
- `course`: `CourseEdits.load` merges: what a loaded file holds replaces the
  edits of the same files and strings, and other edits stay, so loading one
  lesson keeps another's edits. (It used to replace every edit.)

## 0.6.0 (2026-10-30)

All of a course's text in one JSON file, the words written in its code too:

- `code-text` (new): a course file can carry `"code"`, the strings that read
  as words in the course's source files (labels, commentary, buttons,
  headings), one table per file, as written → as edited. `isProse`,
  `templateParts`, `codeTextProblems`, `liveCodeText`, which swaps edited
  words into the page as it shows them (DOM and SVG text, not canvas).
- `code-scan` (new, Node only, uses the course's `typescript`): `scanCode`,
  `codeTable`, `readSources`, `rewriteCode`.
- `didactics-course export … --code src` adds the code's words; `import`
  writes edited strings back into their source files, checking every one
  first (a string no longer in its file, a template that lost a `${...}`).
- `vite`: `lessonApp` serves `virtual:didactics/code-text`, the table for
  `src` (option `codeText`: folders, or `false`); also `codeTextModule`.
- `course`: `exportCourse(title, files, now?, code?)`; `readCourse(raw,
  known?, knownCode?)` also returns `code` (only the changed strings);
  `courseEdits({ …, code? })` puts the code table in the downloaded file and
  keeps and shows edited strings. **Breaking:** `CourseEdits.file()` and
  `load()` now return promises; new `hasCode`.
- `course-view`: the Settings text says the download has the words in the
  drawings and pages too, when it does.
- `styles/kit.css`: a hidden `.btn` stays hidden (Settings showed "Reload
  to read it" and "Back to the built-in text" when there was nothing to do).

## 0.5.0 (2026-10-29)

Gaps found moving a fourth course (Out of Auto, photography) onto Didactics:

- `figure`: `frame({ drawing, lines?, extra? })` puts the text box and
  controls under any drawing (a canvas, a video, a photo), which gets the
  class `fig-drawing`; `canvasFrame(w, h, lines, { scale? })` makes the
  canvas. `frame(w, h, lines)` is unchanged, and its result now also has
  `drawing` (the svg).
- `figure`: `slider(label, { value, show, onInput, steps | min, max, step,
  scale, color })`. `steps` walks a list of set values; `scale: 'log'` runs
  min to max by ratio. `show`, `onInput`, `value` and `set` deal in real
  values, the input in positions, so resume keeps working. The positional
  form is unchanged.
- `units`: `length(m, units)`, a distance in cm, m or km, or in, ft or mi.
- `figure`: a figure can check its block's options, `figure<O>(goals,
  build, { options: (o) => problems })` (also `quiz` and `check`, and a
  still by `Object.assign`); `lessonProblems` and `referenceProblems` run it.
  `O` types the options the build function gets.
- `figure`: a figure that draws once something loads calls
  `t.waitFor(promise)`; `FigureHandle.ready` and `standaloneFigure(...).ready`
  settle when everything it waited for has (failed or not), and
  `figureReady(handle)` gives a promise for any figure.
- `photos` (new): `LICENSES`, `isLicenseId`, the `Photo` credit fields (a
  course extends the type with what its photos are of), `credit(photo)`,
  `creditsView({ photos, name?, intro?, after?, empty?, title? })` and
  `photoProblems`. Fetching and subjects stay in each course.
- `gallery` (new): `galleryPage({ figures, lessons, save, only? })`, every
  figure on one page with its lesson caption and `data-figure`, and
  `data-ready` once all are ready. `frozen` (new): imported first, `?frozen`
  seeds `Math.random` and runs animation on a fake clock; `freezeClock()`.
- `lesson`: `countComing: true` counts every lesson for "Lesson 3 of N", for
  a course whose home page shows its whole plan.
- kit.css: `.fig-drawing` spans the figure like `.fig-svg`.

## 0.4.0 (2026-10-28)

Gaps found moving a third course (Circuitry) onto Didactics:

- `overflow`: shapes inside an SVG are no longer flagged; an SVG clips its
  own drawing, so only the svg itself is measured.
- `reference` (new): `referenceView({ sections, store, prose, figures,
  lessons?, blocks?, glossary? })`, the reference page Circuitry and Dirt
  each wrote for themselves: a contents list, then sections tied to lessons,
  with `text`, `terms`, `table`, `steps`, figure (`interactive_diagram` /
  `diagram`, by `id`) and `glossary` blocks, and `blocks` for a course's own
  types. `referenceProblems` for content tests. The file's types and
  `referenceShapeProblems` are in `blocks`; the course file checks reference
  files, and `didactics-course upgrade` (`upgradeReference`) turns the old
  `kind`/`figure` blocks into `type`/`id`. kit.css styles the page.
- `figure`: `standaloneFigure(factory, { caption, save, goal?, options? })`
  shows a figure outside a lesson, captioned as a lesson would, with a
  `close`; `testContext(save)` is a context for tests that collects scores;
  `placeCaption` is the caption step the lesson player uses.
- `settings`: the one-file section speaks of photos only for an app that has
  them (`offline`, or `oneFile.offline`), and `oneFile.text` replaces its
  words.
- `lesson`: "Lesson 3 of N" counts only written lessons; `of` lets the course
  say. `placeholder` is exported.
- `progress`: `emptyProgress(units, { fixedUnits: true })` marks a course
  with one unit system; `migrateProgress` then keeps its units whatever was
  stored, and Settings shows no units switch.
- `quiz-view`: an `empty` message for a reader with no cards (an empty deck,
  or every card waiting on a lesson), instead of an empty tally.

## 0.3.1 (2026-10-28)

- `course`: `formatJson` keeps every object's and list's line breaks, not
  just the one-line ones, so a block opened on its parent's line and spread
  over several (a key-ideas list, a check's questions) comes back as it was.
  `oneLinePaths` became `jsonLayouts`, which says where each one breaks.

## 0.3.0 (2026-10-28)

Gaps found moving a second course (Dirt) onto Didactics:

- `shell`: `topBar` and `appShell` take a `mark` (a logo before the words,
  which then stack beside it), and `title` can be a node.
- `lesson`: a lesson marked `coming`, or with no parts, sends the reader back
  `home` instead of opening blank.
- `progress`: the radio's fields (`talk`, `introSeen`, `heard`) are optional
  on `Progress` and required on `RadioProgress`, which extends it. `emptyProgress(units, { radio:
  false })` leaves them out, and `migrateProgress` keeps them only when its
  empty save has them. `emptyProgress()` still returns them, so an app with a
  radio types its save as `RadioProgress` (breaking only for code
  that reads `heard` from a plain `Progress`).
- `course`: `didactics-course upgrade` and `import` keep each file's layout,
  so hand-compact one-line blocks stay on one line (`formatJson`).
- `vite`: `manifest.icons` adds icons after the three PNGs.

## 0.2.0 (2026-10-28)

- Lesson blocks are typed: `text`, `key_ideas`, and callouts by `id` for
  what the course draws, `interactive_diagram`, `diagram` and `quiz`, with an
  optional `aspect_ratio` (blocks.ts). An id with no code shows a placeholder
  box. `lessonProblems` checks a callout's type against its code. Breaking:
  `kind`/`figure` became `type`/`id`; `npx didactics-course upgrade` or
  `upgradeLesson` converts old files, and readers' places in lessons survive.
- `course`, `course-view` and `bin/didactics-course`: the whole course as one
  JSON file, out and back in, from the command line or from Settings in the
  app (edited text read on this device before it is committed).
- `shell`: the top bar with the wordmark and the dropdown page menu
  (`appShell`, `topBar`, `pageMenu`); kit.css styles `.navmenu`, and the old
  row of links in the bar is gone.
- Theme properties `--type` (the slip's typewriter) and `--page-width`.
- `settingsView` takes `sections`.

## 0.1.0 (2026-10-28)

First release, taken out of Clouds (its `packages/lesson-kit`) with no change
in behaviour. Differences from that copy:

- Imported as `didactics/<module>`; the `exports` map lists each module.
- `Units` lives in `units` (still re-exported from `progress`).
- The Vite helper also ships compiled (`lib/vite.js`, `lib/vite.d.ts`), and
  `lessonApp()` keeps Vite's dev server from pre-bundling the library.
- The update banner's sessionStorage key is `didactics.update-tried`.
