---
name: new-figure
description: Add a figure to a course lesson on Rob's courses site: a live figure, a still, a JSON chart or map, a guess-first figure or the check, with the Didactics figure API and the course's tests.
---

# Adding a figure

Redrawing one that exists? Use the `redraw-figures` skill, which leans on this one.

A lesson block names a figure by `id`; the course maps the id to code. Read
the "Figures" section of the lesson guide
(https://claude.ai/artifact/9Y8iYVPYjPyk315cFAR8CP) and Didactics' README
("A palette and the figure kit", "A figure", "Charts from JSON", "Live
charts from JSON", "Maps of real places", "Tests") before writing one.

## 0. Start from what it is for

Before a kind, a control or a color, write one sentence: **what should the
reader be able to work out from this figure that they could not from the
text?** Everything else is backed out of it, in this order (Rob, 23 Dec 2026):

1. **What to show**: the quantities, shapes and comparisons that reasoning
   needs, and nothing that competes with them.
2. **The question** (the task, and the guess if there is one): answering it
   takes the reasoning in the sentence. A question the reader can answer
   without the drawing, or by fiddling, is the wrong one.
   **Intuition before arithmetic** (Rob, 24 Dec 2026): ask what can be judged
   by looking, comparing or trying (which one, which way, where, a little or
   a lot), never a number the reader would have to be told or calculate. If
   the screen does not hold what the answer needs, change the question; do
   not add variables until the sum is possible. Test it: cover the answer and
   say aloud how a reader would get there. "They would know it", "they would
   multiply" and "they would pick one" all fail. Often no guess is best: the
   reader moves the thing until it matches the evidence and the figure does
   the sum (Geology `spillover`: raise the water to the marks the flood left).
3. **The controls**: each one changes something the question turns on, and
   the change can be seen in the drawing. Drop the rest.
4. **The readout and labels**: say what just happened in the words of the
   question, with units.
5. **The look**, last.

Put the sentence in the comment at the top of the figure's file, and check
the finished figure against it. A reviewer gets the same sentence.

## 1. Choose the kind

Ask what the reader should see change. In order of preference:

1. **No code at all**: a chart from the block's JSON. Stills
   (`didactics/charts`: timeline, tree, scale, plate; `map` from
   `didactics/maps`), a photo (`"id": "photo"`, see `pick-images`), or a live
   chart (`didactics/live-charts`, README "Live charts from JSON"):
   `hotspots` (tap or find the parts of a picture), `compare` (wipe or step
   between pictures of one view), `timeline-live` (play through, or put in
   order), `scale-guess` (guess a hidden bar; only when the other bars let a reader
   place it), `groups` (sort into groups),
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
     sliders })` so the reader predicts before the sliders unlock, if the
     prediction passes the test in step 0. Options that differ only in size
     (5, 50 or 500) nearly always fail it.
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

### The look

- **Two kinds.** A marquee (a painted scene, `diagram-art/stage`; one every 3
  to 5 lessons) introduces a concept, has no guess and is a playground.
  Everything else is an everyday figure: a light SVG drawing or chart on a
  quiet grainy ground (`diagram-art/sheet`: `sheet`, `stillSheet`). PAPER suits
  charts and flat drawings, DUSK things with light on them, TURF football.
- Words with `words()` from `diagram-art/type`, at least 11 px on a phone.
  `edge: 'none'` and dark ink on paper.
- Drawing and controls fit one phone screen together (390 by 844).
- Backgrounds stay quiet: no scenery that competes with the marks. Light
  grounds are pale, near white; Rob read a stronger one as sand.
- Each course has its own look. Read its section in the Courses repo's
  `docs/diagram-styles.md` first, and draw with its `figures/look.ts`. Charts
  use `diagram-art/axes`.
- **Motion is smooth and quick.** Rob found slow, jittery dots failed "to
  convey motion effectively". Things that travel use `diagram-art/traffic`:
  one speed on every road (about 280 units a second), a short trail, and the
  same element moved from frame to frame. Never rebuild the drawing or round
  positions on each frame.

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
