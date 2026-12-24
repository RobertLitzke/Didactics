---
name: field-guide-plates
description: Add or redo the drawn field guide plates of a course on Rob's courses site: a plate drawing per lesson in the course's style, and the two to four lines worth keeping.
---

# Field guide plates

A course's field guide (Didactics `field-guide.ts`, README "The field guide")
is an illustrated book: every finished lesson adds a numbered **plate**, a
drawing made in code in the course's own style, with two to four lines worth
keeping under it. Rob approved the look on 24 Dec 2026 from the Rocks and
Football pilots (`courses/rocks/src/plates.ts`, `courses/football/src/plates.ts`
in the Courses repo: read both before starting). His notes on the pilot:

- "better than before": the plate plus the lines to keep, not the summary;
- no story line ("that part is not great"): a plate has no anecdote, no
  "In 1908 ..." hook. Only the drawing, its title, the `keep` lines and the
  link back to the lesson (added by the library);
- plates are vector, drawn in code, never an image file, so the data stays light.

## 0. What a plate is for

A plate is the page of a field guide a reader would open a year later to
recognize, name or use the thing the lesson taught. Write down, for each
lesson, the one thing the plate should let the reader do again (tell feldspar
from quartz; spot Cover 2 before the snap; read a supply and demand shift).
Draw that, and write the `keep` lines for it. Purpose first, as for figures
(`redraw-figures`, `new-figure`): the drawing communicates, the look comes after.

## 1. The lesson's JSON

```json
"plate": {
  "draw": "stones",
  "options": { "species": ["k-feldspar", "plagioclase", "quartz", "biotite"] },
  "title": "Feldspar, quartz and mica",
  "keep": [
    "**Feldspar flashes and quartz does not.** Feldspar cleaves two ways and its faces flash together; quartz is glassy, with curved fracture.",
    "**Mica peels in thin, springy sheets**, silvery in muscovite and black in biotite."
  ]
}
```

Append it as the lesson file's last key (keep the rest of the file's layout
byte for byte). Every written lesson gets one: trunk, branches and bridges.

- `title`: the subject, not the lesson's question ("Cover 2", not "How did
  1970s defenses choke the game down?"). Sentence case, under about 40 characters.
- `keep`: two to four lines (tests allow one to five; aim for two to four).
  Each a bold lead that is a claim with a verb, then at most one sentence;
  stands alone; what a reader would look up later: a field mark, a rule of
  thumb, a definition, how a thing is named or measured, a safety rule (always
  keep those). No dates, people, places or anecdotes unless they are the thing
  to remember. Numbers only as reference values with units. Not a copy of the
  summary: the summary recaps the lesson as read; a plate is the reference.
  Every claim must be one the lesson itself makes (check its text); add nothing new.
- American English (color, gray, fiber). Rob's style rules apply
  (project memory `writing-style`): no dashes as punctuation, no dramatic
  colons, no aphorisms, no "this lesson", precise technical terms.

## 2. The drawings: `src/plates.ts`

One module per course exports `PLATES: Record<string, PlateDrawing>`
(`didactics/field-guide`), each `(options) => Element`. Keep the kinds few
and data driven: one to four kinds per course, each fed by `options`, so most
plates are JSON and only a few need new code. Reuse the course's own figure
code and data (the specimens package, the play board, a course's chart or
diagram helpers) so a plate never disagrees with the lesson's figures.

- Draw in the course's look (`docs/diagram-styles.md`, the comment on top of
  its `figures/look.ts` or `art.ts`): its grounds, inks and colors, each color
  meaning what it means in the lesson. Everyday figure style, not a marquee:
  light, still, no animation, no controls, no readout.
- About 420 units wide, height to suit; a plate is shown about 340 to 600 px
  wide and as an 80 px thumbnail, so it must read at both: one subject, large
  shapes, at most a few labels (11 px minimum on a phone; the `sheet()`
  ground scales type for you), no paragraph of words inside the drawing.
- It is drawn twice (plate and thumbnail): no ids that clash, no timers,
  nothing heavier than a still figure. A canvas grain via `sheet()` is fine.
- Information first: a plate drawn not to scale says so; a chart stays a true chart.
- A lesson whose subject has no picture (a history or a principle) still gets
  a plate: the diagram that sums it up (a timeline at true dates, a before and
  after, a labelled mechanism), never decoration.

Wire it in `src/main.ts`: `fieldGuide: { plates: PLATES }` in `defineCourse`.
A course with its own guide page (Clouds passes `fieldGuide: false` and calls
`fieldGuideBody`) passes `plates: PLATES` to `fieldGuideBody` instead.

## 3. Test

Copy `courses/rocks/test/plates.test.ts` into the course's `test/` (adjust the
lessons import: `WRITTEN`, or filter its lessons list for written ones). It
checks every plate is well formed, names a drawing that exists, and draws.

## 4. Look at every plate, then have it reviewed

1. `cd courses/<course> && npx vite build`, then from the Courses root
   `node tools/plates/shots.cjs <course> /tmp/plates-<course> <port>` (a free
   port of your own): one picture per plate at phone width and the whole page.
2. Look at each picture yourself. Fix overlapping or clipped words, words
   under 11 px, a thumbnail that reads as nothing, colors that contradict the
   lesson's, any drawing that does not show the plate's purpose.
3. Review: reread each lesson's text against its `keep` lines and drawing.
   Every claim must be in the lesson; nothing is a story line; the lines are
   what a reader would look up later. Fix what fails.

## 5. Finish

From the Courses root: `npm test -w courses/<course>` (or `npx vitest run` in
the course), `npx tsc --noEmit` in the course, and `npm run build` for the
site when you are the last to push (or at least the course's `npx vite build`).
Commit only your course's files, with a message naming the course and the
number of plates. Push to `main` (allowed): on a rejected push,
`git pull --rebase origin main` and push again; never force. Leave the
Gemini queue and the version alone; the thread that started the roll-out
handles those.
