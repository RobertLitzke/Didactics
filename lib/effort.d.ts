/** Words read a minute, and minutes for each kind of figure. */
export declare const EFFORT: {
    readonly wordsPerMinute: 180;
    readonly lab: 2;
    readonly still: 0.5;
    readonly quiz: 2;
};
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
    parts?: readonly {
        blocks?: readonly EffortBlock[];
    }[];
}
export interface Effort {
    /** Minutes for each part, in order. */
    parts: number[];
    /** Live figures: blocks of type interactive_diagram. */
    labs: number;
}
/** Words in a string, leaving out markup, footnote marks and emphasis. */
export declare function countWords(s: unknown): number;
/** The minutes of each part of a lesson and its number of labs. */
export declare function lessonEffort(lesson: EffortLesson): Effort;
/** Minutes from part `from` (0 for the whole lesson) to the end. */
export declare const minutesFrom: (e: Pick<Effort, "parts">, from?: number) => number;
/** "~14 min", never under 1. */
export declare const minutesLine: (minutes: number) => string;
/**
 * The badge's words: "~14 min · 3 labs" for a lesson not begun, or
 * "~6 min left" from the part a reader left it at.
 */
export declare function effortLine(e: Effort, from?: number): string;
export {};
