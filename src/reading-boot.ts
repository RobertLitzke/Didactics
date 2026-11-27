// The part of reading.ts that the build needs (vite.ts readingBoot): where the
// reader's text size and look are kept, and the script that puts them on
// <html> before the first paint. It imports nothing, so it runs in Node too.

/** Where the choice is kept: one key for the whole site. */
export const READING_KEY = 'didactics.reading';

/**
 * readReading and applyReading (reading.ts) as a script for the page's <head>,
 * run before the first paint so a Night reader never sees a flash of the
 * course's own colours. Kept short and in plain ES5: it is inlined into every page.
 */
export const READING_BOOT = `(function(){try{var r=JSON.parse(localStorage.getItem(${JSON.stringify(READING_KEY)})||"{}"),d=document.documentElement;if(r.look==="paper"||r.look==="night")d.setAttribute("data-look",r.look);if(typeof r.size==="number"&&r.size>=0.8&&r.size<=1.6&&r.size!==1)d.style.setProperty("--reading-scale",String(r.size))}catch(e){}})();`;
