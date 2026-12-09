// @vitest-environment happy-dom
// Lessons as episodes for the Courses Android app: the audio tags on lesson
// text (blocks.ts), the episode script made from them (episode.ts), the
// site's listening record and lab queue (listening.ts), the bridge to the app
// (native.ts), the lab page (lesson.ts, lab mode), and the rule that on the
// plain web none of it shows.

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { lessonShapeProblems } from '../src/blocks';
import { episode, speechText } from '../src/episode';
import { dropFromLab, heardIn, labQueue, LISTENING_KEY, markListened, migrateListening, nextInLab, readListening, syncDone } from '../src/listening';
import { nativeApp, parseAppMessage, resetNativeApp } from '../src/native';
import { courseHome, courseStore, defineCourse } from '../src/app';
import { lessonView, prose, type Lesson } from '../src/lesson';

globalThis.IntersectionObserver ??= class { observe() {} disconnect() {} } as unknown as typeof IntersectionObserver;
const settle = () => new Promise((r) => setTimeout(r, 0));
const nav = { navigate: () => {}, replace: () => {} };

/** A lesson with plain prose, a figure paragraph beside a still, a bridge for the ear, and a check. */
const tagged = (id = 'rift'): Lesson => ({
  id,
  n: 1,
  title: 'How a rift opens',
  teaches: 'Rifts, grabens and new oceans',
  summary: ['**Rifts** pull the crust apart.', 'Oceans start as rifts.'],
  footnotes: {
    side: { kind: 'digression', title: 'Lake Baikal', text: 'The deepest lake sits in a rift.' },
    tech: { kind: 'technical', title: 'Graben', text: 'A block dropped between faults.' },
  },
  parts: [
    {
      title: 'Pulling apart',
      blocks: [
        { type: 'text', text: 'The crust stretches by about 2 cm a year.[^side]' },
        { type: 'text', text: 'In the figure below, drag the slider to pull the plates.', audio: 'figure' },
        { type: 'diagram', id: 'pull', caption: 'Two plates pulling apart' },
        { type: 'text', text: 'So the middle drops as a [[graben|crust]].[^tech]', audio: 'only' },
        { type: 'text', text: 'Its floor sinks 1500–2000 m.', say: 'Its floor sinks between fifteen hundred and two thousand metres.' },
      ],
    },
    { title: 'Check', blocks: [{ type: 'quiz', id: 'check', caption: 'Three rifts' }] },
  ],
});

describe('audio tags', () => {
  it('are checked with the lesson\'s shape', () => {
    expect(lessonShapeProblems(tagged(), 'rift')).toEqual([]);
    const bad = tagged();
    bad.parts[0].blocks[0] = { type: 'text', text: 'x', audio: 'loud' as never };
    bad.parts[1].blocks.unshift({ type: 'text', text: 'y', audio: 'figure' }, { type: 'text', text: 'z', say: ' ' });
    (bad.parts[0].blocks[2] as { lab?: unknown }).lab = 'no';
    (bad as { audio?: unknown }).audio = true;
    const problems = lessonShapeProblems(bad, 'rift').join('\n');
    expect(problems).toContain('"audio" on a lesson can only be false');
    expect(problems).toContain('"audio" should be one of figure, only, spoken');
    expect(problems).toContain('"say" should be the words to speak');
    expect(problems).toContain('"lab" should be true or false');
    // The check counts as a figure, so a figure paragraph beside it is fine.
    expect(problems).not.toContain('needs a figure in its part');
    const lonely = tagged();
    lonely.parts[0].blocks = [{ type: 'text', text: 'See the chart.', audio: 'figure' }];
    expect(lessonShapeProblems(lonely, 'rift').join('\n')).toContain('a "figure" paragraph needs a figure in its part');
  });
});

describe('episode', () => {
  it('speaks the prose and the bridges, leaves the figure text for the lab, and ends with the recap', () => {
    const e = episode(tagged(), { course: 'geology', courseTitle: 'Geology' })!;
    const text = e.parts.flatMap((p) => p.segments.map((s) => `${s.kind}: ${s.text}`));
    expect(text).toEqual([
      'opening: Geology. How a rift opens',
      'heading: Pulling apart',
      'body: The crust stretches by about 2 centimetres a year.',
      'aside: Lake Baikal. The deepest lake sits in a rift.',
      'body: So the middle drops as a graben.',
      'body: Its floor sinks between fifteen hundred and two thousand metres.',
      'heading: Check',
      'recap: To sum up. Rifts pull the crust apart. Oceans start as rifts.',
      'close: That is the end of the episode. The 1 figure and the check for this lesson are waiting in the lab.',
    ]);
    expect(e.lab).toEqual({ figures: 1, labs: 0, check: true });
    expect(e.words).toBeGreaterThan(30);
    expect(e.minutes).toBeCloseTo(e.words / 150, 1);
  });

  it('leaves out asides when asked, and makes no episode for a lesson turned off or not written', () => {
    const e = episode(tagged(), { course: 'geology', courseTitle: 'Geology', asides: false })!;
    expect(e.parts[0].segments.some((s) => s.kind === 'aside')).toBe(false);
    expect(episode({ ...tagged(), audio: false }, { course: 'g', courseTitle: 'G' })).toBeNull();
    expect(episode({ ...tagged(), coming: true }, { course: 'g', courseTitle: 'G' })).toBeNull();
  });

  it('turns markup, units, ranges and symbols into words, and respells from the lexicon', () => {
    expect(speechText('**Hot** *rock* at 1200 °C, 7 km/s, 250 Ma and 3–4 × 10 km.')).toBe(
      'Hot rock at 1200 degrees Celsius, 7 kilometres per second, 250 million years ago and 3 to 4 times 10 kilometres.');
    expect(speechText('CO₂ near c. 1788 in [[deep time]] and [[plates|@plate-tectonics]].[^n]')).toBe('CO2 near around 1788 in deep time and plates.');
    expect(speechText('A 5 million year gap, 30% of it.')).toBe('A 5 million year gap, 30 percent of it.');
    expect(speechText('Lemaître met Buys Ballot.', { Lemaître: 'Lemetruh', 'Buys Ballot': 'Boys Ballot' })).toBe('Lemetruh met Boys Ballot.');
  });
});

describe('the listening record', () => {
  beforeEach(() => localStorage.clear());

  it('keeps each lesson once, its latest, and drops what it cannot read', () => {
    const l = migrateListening({ heard: [
      { course: 'geology', lesson: 'rift', at: '2026-12-01T10:00:00Z' },
      { course: 'geology', lesson: 'rift', at: '2026-12-02T10:00:00Z', title: 'Rifts' },
      { course: 'geology', at: '2026-12-02T10:00:00Z' },
      { course: 'geology', lesson: 'x', at: 'not a date' },
      'junk',
    ] });
    expect(l.heard).toEqual([{ course: 'geology', lesson: 'rift', at: '2026-12-02T10:00:00Z', title: 'Rifts' }]);
    expect(readListening().heard).toEqual([]);
  });

  it('makes a lab queue of lessons heard and not done, oldest first, and follows the course\'s save', () => {
    let l = migrateListening(null);
    l = markListened(l, { course: 'geology', lesson: 'a', at: '2026-12-01T00:00:00Z' });
    l = markListened(l, { course: 'astronomy', lesson: 'b', at: '2026-12-02T00:00:00Z' });
    l = markListened(l, { course: 'geology', lesson: 'c', at: '2026-12-03T00:00:00Z' }, true);
    expect(labQueue(l).map((h) => h.lesson)).toEqual(['a', 'b']);
    expect(nextInLab(l, 'geology', 'a')?.lesson).toBe('b');
    const done = syncDone(l, 'geology', (id) => id === 'a' || id === 'c');
    expect(labQueue(done).map((h) => h.lesson)).toEqual(['b']);
    expect(syncDone(done, 'geology', (id) => id === 'a' || id === 'c')).toBe(done);
    // Marked not done again: back in the queue.
    expect(labQueue(syncDone(done, 'geology', (id) => id === 'c')).map((h) => h.lesson)).toEqual(['a', 'b']);
    expect(labQueue(dropFromLab(l, 'astronomy', 'b')).map((h) => h.lesson)).toEqual(['a']);
    expect([...heardIn(l, 'geology').keys()]).toEqual(['a', 'c']);
  });
});

describe('the bridge to the app', () => {
  const sent: string[] = [];
  let push: ((e: { data: unknown }) => void) | undefined;
  const fake = { postMessage: (m: string) => sent.push(m), addEventListener: (_t: string, f: (e: { data: unknown }) => void) => (push = f) };
  beforeEach(() => {
    localStorage.clear();
    sent.length = 0;
    resetNativeApp();
  });
  afterEach(() => {
    delete (globalThis as { coursesNative?: unknown }).coursesNative;
    resetNativeApp();
  });

  it('is null on the plain web', () => {
    expect(nativeApp({}, {})).toBeNull();
    expect(parseAppMessage('{"type":"status","ready":true}')).toEqual({ type: 'status', ready: true });
    expect(parseAppMessage('nope')).toBeUndefined();
  });

  it('says hello, and notes each episode the app says was heard', () => {
    const app = nativeApp({ course: 'geology', isDone: (id) => id === 'done-one' }, { coursesNative: fake })!;
    expect(JSON.parse(sent[0])).toEqual({ type: 'hello', course: 'geology' });
    app.send({ type: 'listen', course: 'geology', lesson: 'rift' });
    expect(JSON.parse(sent[1])).toEqual({ type: 'listen', course: 'geology', lesson: 'rift' });
    push!({ data: JSON.stringify({ type: 'listened', heard: [
      { course: 'geology', lesson: 'rift', at: '2026-12-08T10:00:00Z', title: 'Rifts' },
      { course: 'geology', lesson: 'done-one', at: '2026-12-08T11:00:00Z' },
    ] }) });
    const kept = JSON.parse(localStorage.getItem(LISTENING_KEY)!);
    expect(labQueue(migrateListening(kept)).map((h) => h.lesson)).toEqual(['rift']);
  });
});

describe('the lab page', () => {
  beforeEach(() => localStorage.clear());

  it('the lesson page hides the episode\'s own bridges and shows the rest', () => {
    const { store } = courseStore('lab-page');
    const root = document.createElement('div');
    lessonView({ lessons: [tagged()], figures: {}, store, prose: (t) => prose(t, {}) })(root, { ...nav, params: { id: 'rift' } });
    const text = root.querySelector('.article')!.textContent!;
    expect(text).toContain('The crust stretches');
    expect(text).toContain('drag the slider');
    expect(text).not.toContain('So the middle drops');
  });

  it('shows only the figures, their text and the check, all at once, and finishing it finishes the lesson', async () => {
    const { store } = courseStore('lab-page-2');
    const root = document.createElement('div');
    lessonView({ lessons: [tagged()], figures: {}, store, prose: (t) => prose(t, {}), mode: 'lab', course: 'Geology',
      labNext: () => ({ href: '../astronomy/#/lesson/moon/lab', title: 'The Moon (Astronomy)' }) })(root, { ...nav, params: { id: 'rift' } });
    await settle();
    const article = root.querySelector('.article')!;
    expect(article.querySelectorAll('section.part').length).toBe(2);
    expect(article.textContent).toContain('drag the slider');
    expect(article.textContent).not.toContain('The crust stretches');
    expect(article.textContent).not.toContain('So the middle drops');
    expect(article.querySelectorAll('figure').length).toBe(2);
    expect(root.querySelector('.lesson-band .eyebrow')!.textContent).toBe('Lab · Geology · Lesson 1 of 1');
    const finish = root.querySelector<HTMLButtonElement>('.gate .btn-big')!;
    expect(finish.textContent).toBe('Finish the lab');
    finish.click();
    await settle();
    expect(store.get().lessons.rift?.done).toBe(true);
    expect(root.querySelector('.lab-next')!.textContent).toContain('The Moon (Astronomy)');
    expect(root.querySelector<HTMLAnchorElement>('.lab-onward a.btn')!.getAttribute('href')).toBe('../astronomy/#/lesson/moon/lab');
  });
});

describe('on the plain web', () => {
  beforeEach(() => {
    localStorage.clear();
    resetNativeApp();
  });
  afterEach(() => {
    delete (globalThis as { coursesNative?: unknown }).coursesNative;
    resetNativeApp();
  });

  it('a course shows no Listen, no playlist and no lab, even with a listening record', async () => {
    localStorage.setItem(LISTENING_KEY, JSON.stringify({ v: 1, heard: [{ course: 'quiet', lesson: 'rift', at: '2026-12-08T10:00:00Z' }] }));
    document.body.innerHTML = '<div id="app"></div>';
    location.hash = '';
    defineCourse({ id: 'quiet', title: 'Quiet', lessons: [tagged()], figures: {}, prose: (t) => prose(t, {}) });
    await settle();
    expect(document.querySelector('.lesson-card')).not.toBeNull();
    expect(document.querySelector('.listen-controls, .listen-bar, .heard-mark')).toBeNull();
    location.hash = '#/lesson/rift';
    await settle();
    expect(document.querySelector('.lesson-meta')).not.toBeNull();
    expect(document.querySelector('.listen-controls')).toBeNull();
  });

  it('inside the app, cards get Listen and Add, a heard lesson its mark and Lab, and the home a playlist bar', () => {
    const sent: string[] = [];
    localStorage.setItem(LISTENING_KEY, JSON.stringify({ v: 1, heard: [{ course: 'loud', lesson: 'rift', at: '2026-12-08T10:00:00Z', title: 'How a rift opens' }] }));
    const native = nativeApp({ course: 'loud' }, { coursesNative: { postMessage: (m: string) => sent.push(m) } })!;
    const { store } = courseStore('loud');
    const root = document.createElement('div');
    courseHome({ title: 'Loud', lessons: [tagged(), tagged('graben')], store, app: { native, course: 'loud' } })(root, { ...nav, params: {} });
    const cards = root.querySelectorAll('.lesson-card');
    expect(cards[0].querySelector('.heard-mark')).not.toBeNull();
    expect(cards[0].querySelector<HTMLAnchorElement>('.listen-lab')!.getAttribute('href')).toBe('#/lesson/rift/lab');
    expect(cards[1].querySelector('.heard-mark')).toBeNull();
    cards[1].querySelector<HTMLButtonElement>('.listen-play')!.click();
    expect(JSON.parse(sent.at(-1)!)).toEqual({ type: 'listen', course: 'loud', lesson: 'graben' });
    const bar = root.querySelector('.listen-bar')!;
    expect(bar.querySelector('.listen-labs')!.textContent).toBe('1 lab waiting');
    bar.querySelector<HTMLButtonElement>('.listen-course')!.click();
    expect(JSON.parse(sent.at(-1)!)).toEqual({ type: 'enqueueMany', course: 'loud', lessons: ['graben'] });
  });
});
