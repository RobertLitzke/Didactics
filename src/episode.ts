// A lesson as a spoken episode, for the Courses Android app: the lesson's
// prose read start to finish, its figures and the check saved for the lab
// page afterwards (lesson.ts, lab mode). Made at build time from the lesson
// JSON and its `audio` tags (blocks.ts), so the episode is never a second
// copy of the text to keep in step.
//
//   episode(lesson, { course: 'geology', courseTitle: 'Geology' })
//
// What it says, in order: the course and the lesson's title; each part's
// title and its spoken paragraphs (untagged, `only` and `spoken`; a `say`
// stands in for its paragraph's text); after a paragraph that marks a
// digression footnote, that note as an aside, opened by a short sound in the
// app; the summary as a recap; and one line on what waits in the lab. Left
// out: key ideas, every figure, `figure` paragraphs, technical footnotes and
// the check. Text is turned into plain words a voice can read (speechText).
//
// No imports beyond blocks, no DOM: the site build runs it in Node (lib/).

import { isDiagram, type Block } from './blocks.ts';

/** What a segment is, so the app can choose its voice, its pause, and the sound before an aside. */
export type SegmentKind = 'opening' | 'heading' | 'body' | 'aside' | 'recap' | 'close';

export interface EpisodeSegment {
  kind: SegmentKind;
  /** Plain words: no markup. The app splits them into sentences. */
  text: string;
}

export interface EpisodePart {
  title: string;
  segments: EpisodeSegment[];
}

/** One lesson's episode, as the build writes it to `<course>/audio/<lesson>.json`. */
export interface Episode {
  format: 1;
  course: string;
  lesson: string;
  title: string;
  parts: EpisodePart[];
  /** Words spoken, asides included. */
  words: number;
  /** Minutes at 150 words a minute, to one decimal. */
  minutes: number;
  /** What waits on the lab page: figures shown, live ones among them, and whether there is a check. */
  lab: { figures: number; labs: number; check: boolean };
}

/** What an episode is made from: a lesson as its JSON has it. */
export interface EpisodeLesson {
  id: string;
  title: string;
  parts: readonly { title: string; blocks: readonly Block[] }[];
  summary?: readonly string[];
  footnotes?: Readonly<Record<string, { kind: string; title: string; text: string }>>;
  coming?: boolean;
  /** false: no episode, for a lesson that is mostly a game. */
  audio?: false;
}

export interface EpisodeOptions {
  /** The course's id, such as "geology". */
  course: string;
  /** The course's name as spoken, such as "Geology". */
  courseTitle: string;
  /** Speak digression footnotes as asides. Default true. */
  asides?: boolean;
  /** Respellings for the voice, whole words or phrases: { "Lemaître": "Lemetruh" }. */
  lexicon?: Readonly<Record<string, string>>;
}

/** Spoken words a minute, for an episode's length. */
export const SPOKEN_WPM = 150;

/** Units after a number, spelled out for the voice. Longest first, so km/s wins over km. */
const UNITS: readonly [string, string][] = [
  ['g/cm³', 'grams per cubic centimetre'],
  ['km/s', 'kilometres per second'],
  ['km/h', 'kilometres per hour'],
  ['m/s', 'metres per second'],
  ['km²', 'square kilometres'],
  ['m²', 'square metres'],
  ['m³', 'cubic metres'],
  ['°C', 'degrees Celsius'],
  ['°F', 'degrees Fahrenheit'],
  ['hPa', 'hectopascals'],
  ['kHz', 'kilohertz'],
  ['MHz', 'megahertz'],
  ['GHz', 'gigahertz'],
  ['Hz', 'hertz'],
  ['dB', 'decibels'],
  ['µm', 'micrometres'],
  ['μm', 'micrometres'],
  ['µs', 'microseconds'],
  ['μs', 'microseconds'],
  ['ms', 'milliseconds'],
  ['nm', 'nanometres'],
  ['mm', 'millimetres'],
  ['cm', 'centimetres'],
  ['km', 'kilometres'],
  ['kg', 'kilograms'],
  ['Ma', 'million years ago'],
  ['Ga', 'billion years ago'],
  ['ka', 'thousand years ago'],
  ['AU', 'astronomical units'],
  ['ly', 'light years'],
  ['kpc', 'kiloparsecs'],
  ['Mpc', 'megaparsecs'],
  ['pc', 'parsecs'],
  ['K', 'kelvin'],
  ['m', 'metres'],
  ['g', 'grams'],
  ['%', 'percent'],
  ['°', 'degrees'],
];

const SUBSCRIPT = '₀₁₂₃₄₅₆₇₈₉';
const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const unitRe = new RegExp(`(\\d)\\s?(${UNITS.map(([u]) => escape(u)).join('|')})(?![\\p{L}\\p{N}²³])`, 'gu');
const unitWords = new Map(UNITS);

/**
 * A paragraph's markup as plain words a voice can read: **bold**, *italic*,
 * [[words|key]] and [[words]] become their words, [^id] goes, units after a
 * number are spelled out (km/s, °C, Ma), a range's dash reads "to", × reads
 * "times", c. reads "around", sub- and superscript digits become digits, and
 * each `lexicon` entry is respelled.
 */
export function speechText(markup: string, lexicon: Readonly<Record<string, string>> = {}): string {
  let t = markup
    .replace(/\[\^[\w-]+\]/g, '')
    .replace(/\[\[([^\]|]+?)(?:\|@?[\w-]+)?\]\]/g, '$1')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/\*(.+?)\*/g, '$1')
    .replace(/<[^>]*>/g, '')
    .replace(/`([^`]*)`/g, '$1');
  t = t.replace(/(\d)\s?[–—-]\s?(\d)/g, '$1 to $2')
    .replace(/(\d)\s?×\s?(\d)/g, '$1 times $2')
    .replace(/×/g, ' times ')
    .replace(/−(\d)/g, 'minus $1')
    .replace(/\bc\.\s?(\d)/g, 'around $1')
    .replace(/\be\.g\.,?/g, 'for example,')
    .replace(/\bi\.e\.,?/g, 'that is,')
    .replace(/\bvs\.?(?=\s)/g, 'versus')
    .replace(/[₀-₉]/g, (d) => String(SUBSCRIPT.indexOf(d)))
    .replace(/(\d)\s?(\d{3})(?!\d)/g, '$1$2');
  t = t.replace(unitRe, (_m, d: string, u: string) => `${d} ${unitWords.get(u)}`);
  t = t.replace(/[⁰-⁹]/g, (d) => String(SUPERSCRIPT.indexOf(d)));
  for (const [from, to] of Object.entries(lexicon).sort((a, b) => b[0].length - a[0].length)) {
    t = t.replace(new RegExp(`(?<![\\p{L}\\p{N}])${escape(from)}(?![\\p{L}\\p{N}])`, 'gu'), to);
  }
  return t.replace(/\s+/g, ' ').replace(/\s([,.;:!?])/g, '$1').trim();
}

const countWords = (s: string) => s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

/** Whether a lesson gets an episode: written, and not turned off with `"audio": false`. */
export const hasEpisode = (l: EpisodeLesson): boolean => !l.coming && l.audio !== false && l.parts.length > 0;

/** A lesson's episode, or null for one that has none (hasEpisode). */
export function episode(lesson: EpisodeLesson, o: EpisodeOptions): Episode | null {
  if (!hasEpisode(lesson)) return null;
  const say = (s: string) => speechText(s, o.lexicon);
  const asides = o.asides !== false;
  const notes = lesson.footnotes ?? {};
  let figures = 0;
  let labs = 0;
  let check = false;
  const parts: EpisodePart[] = lesson.parts.map((part, i) => {
    const segments: EpisodeSegment[] = [];
    if (i === 0) segments.push({ kind: 'opening', text: say(`${o.courseTitle}. ${lesson.title}`) });
    segments.push({ kind: 'heading', text: say(part.title) });
    for (const b of part.blocks) {
      if (isDiagram(b)) {
        if (b.type === 'quiz') check = true;
        else if (b.lab !== false) {
          figures += 1;
          if (b.type === 'interactive_diagram') labs += 1;
        }
        continue;
      }
      if (b.type !== 'text' || b.audio === 'figure') continue;
      const text = say(b.say ?? b.text);
      if (text) segments.push({ kind: 'body', text });
      if (!asides) continue;
      for (const m of b.text.matchAll(/\[\^([\w-]+)\]/g)) {
        const note = notes[m[1]];
        if (note?.kind === 'digression') segments.push({ kind: 'aside', text: say(`${note.title}. ${note.text}`) });
      }
    }
    return { title: part.title, segments };
  });
  const last = parts[parts.length - 1].segments;
  const summary = (lesson.summary ?? []).map(say).filter(Boolean);
  if (summary.length) last.push({ kind: 'recap', text: `To sum up. ${summary.join(' ')}` });
  const waiting = [
    figures ? `${figures} ${figures === 1 ? 'figure' : 'figures'}` : '',
    check ? 'the check' : '',
  ].filter(Boolean).join(' and ');
  last.push({ kind: 'close', text: waiting ? `That is the end of the episode. The ${waiting} for this lesson are waiting in the lab.` : 'That is the end of the episode.' });
  const words = parts.reduce((n, p) => n + p.segments.reduce((m, s) => m + countWords(s.text), 0), 0);
  return {
    format: 1,
    course: o.course,
    lesson: lesson.id,
    title: lesson.title,
    parts,
    words,
    minutes: Math.round((words / SPOKEN_WPM) * 10) / 10,
    lab: { figures, labs, check },
  };
}
