/** Where the choice is kept: one key for the whole site. */
export declare const READING_KEY = "didactics.reading";
/**
 * readReading and applyReading (reading.ts) as a script for the page's <head>,
 * run before the first paint so a Night reader never sees a flash of the
 * course's own colours. Kept short and in plain ES5: it is inlined into every page.
 */
export declare const READING_BOOT: string;
