import { type Block } from './blocks.ts';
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
    lab: {
        figures: number;
        labs: number;
        check: boolean;
    };
}
/** What an episode is made from: a lesson as its JSON has it. */
export interface EpisodeLesson {
    id: string;
    title: string;
    parts: readonly {
        title: string;
        blocks: readonly Block[];
    }[];
    summary?: readonly string[];
    footnotes?: Readonly<Record<string, {
        kind: string;
        title: string;
        text: string;
    }>>;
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
export declare const SPOKEN_WPM = 150;
/**
 * A paragraph's markup as plain words a voice can read: **bold**, *italic*,
 * [[words|key]] and [[words]] become their words, [^id] goes, units after a
 * number are spelled out (km/s, °C, Ma), a range's dash reads "to", × reads
 * "times", c. reads "around", sub- and superscript digits become digits, and
 * each `lexicon` entry is respelled.
 */
export declare function speechText(markup: string, lexicon?: Readonly<Record<string, string>>): string;
/** Whether a lesson gets an episode: written, and not turned off with `"audio": false`. */
export declare const hasEpisode: (l: EpisodeLesson) => boolean;
/** A lesson's episode, or null for one that has none (hasEpisode). */
export declare function episode(lesson: EpisodeLesson, o: EpisodeOptions): Episode | null;
