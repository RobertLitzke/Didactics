---
name: redraw-figures
description: Redesign the figures of a course that already exists, one lesson or a whole course: purpose first, nothing useful lost, the new look, a before and after page and a review.
---

# Redrawing a course's figures

What a figure communicates comes before how it looks. Rob on the first round
(23 Dec 2026): the new look was "A+ but oftentimes compromises on what it
communicates". His rule for every figure since: it "should first be intended
to communicate something and help with reasoning, then from that we should back
out how to structure questions and controls and what to show. That throughline
should remain throughout and subagents should assess it when reviewing."

Read the `new-figure` skill first, and the course's section of the Courses
repo's `docs/diagram-styles.md`. Its step 0 (what the figure is for) and its
rules for the look apply here.

## 1. List the course's figures

Make `tools/redraw/lists/<course>.json` in the Courses repo (format and
commands in `tools/redraw/README.md`), one item a figure, with:

- `purpose`: what the reader should be able to work out from it. Write it from
  the lesson's text around the figure, not from the drawing.
- `states`: the moments worth picturing (each control moved, the guess made).

Then take pictures of the originals (`npm run redraw:shots`). Figures shared by
many lessons (the specimen tray, the play board, the JSON charts) come first,
because one change there covers dozens of lessons.

## 2. For each figure

1. **Judge the original against its purpose.** Does it show what the reasoning
   needs? Does the question need that reasoning? Does each control change
   something the question turns on? Old figures can fail these, and are free
   to change: the wrong thing drawn, a dead slider, a guess that cannot be
   reasoned from the screen or is only a sum ("Intuition before arithmetic" in
   the new-figure skill).
2. **Take an inventory.** List everything the original tells the reader: each
   label, number, scale, comparison, path, and line of its text box.
3. **Give every item a place in the new figure**, or write down why it goes: it
   was wrong, it repeats something, or it does not serve the purpose. "It looks
   cluttered" is a reason to lay it out better, not to drop it. If the phone
   has room for only one of them, information wins over a larger picture.
4. **Then draw it.** If the original's structure works, keep it: new ground,
   type, color and touch, same picture. Most everyday figures need no more.

What the first round lost, and must be kept:

- **A chart the reader reasons with.** The tray's hardness and heft chart is
  how a result narrows the names. A bigger stone does not replace it. Put
  picture and chart side by side and let a result show on both.
- **The design of a play.** Draw every player's planned path from the start,
  arrows for runs and bars for blocks, the paths that matter stronger. Fade
  them once the play runs. No color gives a read away before the guess.
- **A view that shows the pattern.** Look down steeply, close to overhead, at
  anything whose shape on the ground is the point. A low camera hides it.
- **True scales.** On a timeline each entry stands level with its date; let the
  gaps be gaps. Nudge only crowded words, with a short line to the mark.
- **The cause beside the effect**: the bonds inside a splitting crystal, the
  sum behind an answer.

Ids, goals, options and saved state stay the same. If a lesson's sentences
describe the old figure, change them and queue the lesson for review.

## 3. Review

Have an agent that did not draw them review each batch, at phone size, against
the originals. Give it the list (with each `purpose`), the folder of pictures
and the served page, and ask of every figure:

1. **Throughline.** Read the purpose. Does the drawing show what that
   reasoning needs? Does the task or question take that reasoning to answer?
   Could a reader get there by looking and comparing, without arithmetic or a
   number nobody gave them?
   Does each control move something the question turns on, visibly, over its
   whole range? Does the readout answer in the question's terms?
2. **Loss.** What does the old one tell me that the new one doesn't, or says
   less clearly?
3. **Truth.** Is anything false, or at odds with the lesson's text, the
   caption or the label beside it?
4. **Legibility.** Anything overlapping, cut off, under 11 px, or too faint?
5. **Motion.** Does everything that moves glide at one speed, without stutter?
6. **New facts.** Which numbers did the redraw add that the lesson doesn't
   give? List them, and check each against an outside source before shipping
   (in the thread itself, not by subagents: Rob's choice).

Ask for findings worst first, each with the figure, the state and a one-line
fix, and for the figures that are fine to be named as fine. Fix what holds up
before showing Rob.

## 4. Show and ship

- Build the before and after page (`npm run redraw -- <list> --build`) and give
  Rob the link, with `was` and `now` filled in for each figure that changed.
- Tests, type check and `npm run build` pass; then push as usual.
