---
name: new-figure
description: Add a figure to a course lesson on Rob's courses site, or redraw one that exists: a live figure, a still, a JSON chart or map, a guess-first figure or the check, with the Didactics figure API and the course's tests.
---

# Adding or redrawing a figure

Redrawing one that exists? Read "Redrawing an existing figure" at the end first.

A lesson block names a figure by `id`; the course maps the id to code. Read
the "Figures" section of the lesson guide
(https://claude.ai/artifact/9Y8iYVPYjPyk315cFAR8CP) and Didactics' README
("A palette and the figure kit", "A figure", "Charts from JSON", "Live
charts from JSON", "Maps of real places", "Tests") before writing one.

## 1. Choose the kind

Ask what the reader should see change. In order of preference:

1. **No code at all**: a chart from the block's JSON. Stills
   (`didactics/charts`: timeline, tree, scale, plate; `map` from
   `didactics/maps`), a photo (`"id": "photo"`, see `pick-images`), or a live
   chart (`didactics/live-charts`, README "Live charts from JSON"):
   `hotspots` (tap or find the parts of a picture), `compare` (wipe or step
   between pictures of one view), `timeline-live` (play through, or put in
   order), `scale-guess` (guess a hidden bar), `groups` (sort into groups),
   `id-key` (walk a key to a name, or tick features in any order),
   `id-drill` (a quiz naming pictures, which feeds review), `clue-board`
   (clues crossing out a mystery's ideas), `loop` (step round a cycle, or
   build it), `regroup` (the same things grouped two ways), and `map-live`
   (tap places, raise the water, play stages).
   Reach for these first in natural-history lessons; write code only for a
   cause the reader controls (a simulation).
2. **A still** (`diagram` block): the text describes something the reader
   can't see. A plain factory returning `{ node }`, built with `still(w, h)`
   and the pieces in `didactics/draw` (label, line, arrow, curve, redraw…).
3. **A live figure** (`interactive_diagram` block), only if moving a control
   changes something the reader can predict: cause and effect, or behaviour
   over time. A slider that only makes a drawing bigger is a still.
   - Turns on one threshold? Use `guessFirst(t, f, { ask, options, answer,
     sliders })` so the reader predicts before the sliders unlock.
   - A time slider? Give it `player(...)` for a Play button (Rob likes time
     lapses).
   - Would it make a good review card? Add `{ card: { front, back } }` and
     draw starting readings from `startRng(t)`.
4. **The check** is the course's `check` figure (`src/figures/check.ts`),
   driven by the quiz block's `items`; don't make a new one per lesson.

## 2. Write it

- One file per lesson in `courses/<course>/src/figures/<lesson-id>.ts`, figures
  in lesson order; a figure used twice lives in the lesson that first uses it.
- Import from the course's `./kit` (re-exports `didactics/figure` plus `COL`,
  `slider`, `prose`, `tint`). Use `COL` keys, never raw hex, and keep each
  colour's meaning the same in every figure and in `[[words|key]]` prose.
- `figure(['goal', …], (ctx, t, options) => node)`: call `t.done()` when the
  reader meets the goal the block names. `frame(w, h, lines)` gives a drawing,
  `controls` and a `readout` of fixed height (one text box per figure, sized
  for its longest line, so the controls never move).
- Motion with `animate(node, ctx, dt => …)` (stops off screen). Keep anything
  the reader set with `t.keep` if the figure should survive leaving the lesson.
- Physics or maths that a test should check goes in an exported function, not
  inside the drawing code.
- Never hide the diagram while the reader works through it; mark progress on it.

## 3. Register and test

1. Add `id: factory` to the `FIGURES` map in `src/figures/index.ts`.
2. Set the block's `goal` and `task` in the lesson JSON (a task needs a goal).
3. Extend `test/figures.test.ts`: every goal must be reachable, ideally by
   setting sliders or clicking the guess, and exported maths checked against
   known numbers.
4. `npm test -w <course>`, then `npm run dev -w <course>` and open
   `/figures.html?only=<id>` at phone width (`?frozen` for repeatable
   screenshots; some courses' galleries also take `?metric` or `?imperial`).

If the figure would help a second course, it belongs in Didactics as a small
module that names neither course (see this repo's CLAUDE.md for releasing).

## Redrawing an existing figure

What a figure communicates comes before how it looks. Rob on the first round
(23 Dec 2026): the new look is "A+ but oftentimes compromises on what it
communicates". The original may be ugly and still be the clearer figure.

1. **Take an inventory before drawing.** Open the original at phone width, run
   it through its states, and list everything it tells the reader: each label,
   number, scale, comparison, path, and line of its text box. Keep the list.
2. **Give every item a place in the new figure**, or write down why it goes
   (it was wrong, or it repeats something). "It looks cluttered" is a reason
   to lay it out better, not to drop it. If only one of the two fits on a
   phone, the information wins over the larger picture.
3. **Then fix what was wrong.** Old figures can show the wrong thing, have
   poor controls or a confusing guess; those are free to change.

What the first round lost, and must be kept:

- **A chart the reader reasons with.** The specimen tray's hardness and heft
  chart is how a result narrows the names. A bigger stone does not replace
  it. Put the picture and the chart side by side, and let a result show on
  both.
- **The design of a play.** Draw every player's planned path from the start,
  arrows for runs and bars for blocks, with the paths that matter stronger
  than the rest. Fade them once the play runs, and draw the part already run
  solid. Don't let a color give away a read before the guess.
- **A view that shows the pattern.** Look down steeply, close to overhead, at
  anything whose shape on the ground is the point (formations, a wedge). A low
  camera is handsome and hides it.
- **True scales.** On a timeline each entry stands level with its date; let the
  gaps be gaps. Nudge only crowded neighbors, by a year or two, with a short
  line back to the mark. The same goes for distances and bar lengths.
- **The cause beside the effect.** If the original showed why (the bonds inside
  a splitting crystal, the sum behind an answer), keep it in view.

Looks, once that holds:

- **Two kinds of figure.** A marquee (painted on a canvas, one every 3 to 5
  lessons) introduces a concept, has no guess and is a playground. Everything
  else is an everyday figure: a light SVG chart or drawing on a quiet, slightly
  grainy ground, dusk or paper by default (turf for football).
- Quiet backgrounds: no texture or scenery that competes with the marks.
- Drawing and controls fit one phone screen together (390 by 844), with text
  in the drawing at 11 px or more there.
- Ids, goals, options and saved state stay the same. If the lesson's sentences
  describe the old figure, change them and queue the lesson for review.

Check it against the original:

- Keep the old code in git and show Rob before and after on one page.
- Have a reviewer (an agent that did not draw it) try both at phone size and
  answer: what does the old one tell me that the new one doesn't, or says less
  clearly? Is anything false, cut off or too small? Does moving each control
  change something visible? Fix those before showing Rob.
