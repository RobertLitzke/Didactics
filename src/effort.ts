// How long a lesson takes and how many labs it has, worked out from its JSON,
// for a badge such as "~14 min · 3 labs" on the course's tree and the
// catalog's desk. A reader on a short bus ride can then pick a short lesson.
//
// The estimate is rough on purpose: the words read at 180 a minute (text, key
// ideas, captions and tasks), 2 minutes for each live figure (a lab), half a
// minute for each still, and 2 for each quiz, whose questions live in the
// course's code. It is kept per part, so a lesson left part way can say how
// much is left.
//
// No imports, so the catalog can run it in Node at build time (lib/effort.js).

/** Words read a minute, and minutes for each kind of figure. */
export const EFFORT = { wordsPerMinute: 180, lab: 2, still: 0.5, quiz: 2 } as const;

interface EffortBlock {
  type: string;
  text?: unknown;
  title?: unknown;
  points?: unknown;
  caption?: unknown;
  task?: unknown;
}

/** What effort is worked out from: the lesson's parts and their blocks. */
export interface EffortLesson {
  parts?: readonly { blocks?: readonly EffortBlock[] }[];
}

export interface Effort {
  /** Minutes for each part, in order. */
  parts: number[];
  /** Live figures: blocks of type interactive_diagram. */
  labs: number;
}

/** Words in a string, leaving out markup, footnote marks and emphasis. */
export function countWords(s: unknown): number {
  if (typeof s !== 'string') return 0;
  return s.replace(/<[^>]*>|\[\^[^\]]*\]|[*_`]/g, ' ').split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
}

/** The minutes of each part of a lesson and its number of labs. */
export function lessonEffort(lesson: EffortLesson): Effort {
  let labs = 0;
  const parts = (lesson.parts ?? []).map((p) => {
    let words = 0;
    let extra = 0;
    for (const b of p.blocks ?? []) {
      if (b.type === 'text') words += countWords(b.text);
      else if (b.type === 'key_ideas') words += countWords(b.title) + (Array.isArray(b.points) ? b.points.reduce((n: number, x) => n + countWords(x), 0) : 0);
      else {
        words += countWords(b.caption) + countWords(b.task);
        if (b.type === 'interactive_diagram') {
          labs += 1;
          extra += EFFORT.lab;
        } else if (b.type === 'diagram') extra += EFFORT.still;
        else if (b.type === 'quiz') extra += EFFORT.quiz;
      }
    }
    return Math.round((words / EFFORT.wordsPerMinute + extra) * 10) / 10;
  });
  return { parts, labs };
}

/** Minutes from part `from` (0 for the whole lesson) to the end. */
export const minutesFrom = (e: Pick<Effort, 'parts'>, from = 0): number => e.parts.slice(Math.max(0, from)).reduce((a, b) => a + b, 0);

/** "~14 min", never under 1. */
export const minutesLine = (minutes: number): string => `~${Math.max(1, Math.round(minutes))} min`;

/**
 * The badge's words: "~14 min · 3 labs" for a lesson not begun, or
 * "~6 min left" from the part a reader left it at.
 */
export function effortLine(e: Effort, from?: number): string {
  if (from !== undefined && from > 0) return `${minutesLine(minutesFrom(e, from))} left`;
  const labs = e.labs ? ` · ${e.labs} ${e.labs === 1 ? 'lab' : 'labs'}` : '';
  return `${minutesLine(minutesFrom(e))}${labs}`;
}
