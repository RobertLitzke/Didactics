// The blocks a lesson is made of, as its JSON file writes them. Text and key
// ideas are words; every other block is a callout for something the course
// draws, named by id, which the course maps to its own code:
//
//   { "type": "text", "text": "Air cools as it rises." }
//   { "type": "key_ideas", "title": "Hold on to", "points": ["…"] }
//   { "type": "interactive_diagram", "id": "parcel", "caption": "A rising parcel",
//     "task": "Lift it to cloud base", "goal": "base", "aspect_ratio": 1.66 }
//   { "type": "diagram", "id": "edges", "caption": "Sharp and soft edges" }
//   { "type": "quiz", "id": "check", "caption": "Five skies", "task": "Answer them" }
//
// This file has no imports, so the course tools (course.ts, and the command
// line in bin/) can use it outside a browser.
export const AUDIO_TAGS = ['figure', 'only', 'spoken'];
export const DIAGRAM_TYPES = ['interactive_diagram', 'diagram', 'quiz'];
export const BLOCK_TYPES = ['text', 'key_ideas', ...DIAGRAM_TYPES];
/** Whether a block is a callout for a diagram, a figure or a quiz. */
export const isDiagram = (b) => DIAGRAM_TYPES.includes(b.type);
/** Whether a value read from JSON looks like a lesson: an object with `parts`. */
export const isLessonShaped = (v) => typeof v === 'object' && v !== null && Array.isArray(v.parts);
/**
 * What is wrong with a lesson read from JSON, in words, before it goes near
 * the lesson view: parts without blocks, blocks of no known type, or missing
 * the fields their type needs. `where` names it in the messages.
 */
export function lessonShapeProblems(raw, where) {
    if (!isLessonShaped(raw))
        return [`${where}: not a lesson (no "parts" list)`];
    const out = [];
    const str = (v) => typeof v === 'string';
    for (const k of ['id', 'title'])
        if (!str(raw[k]))
            out.push(`${where}: "${k}" should be text`);
    const audio = raw.audio;
    if (audio !== undefined && audio !== false)
        out.push(`${where}: "audio" on a lesson can only be false`);
    const tease = raw.tease;
    if (tease !== undefined && !(str(tease) && tease.trim()))
        out.push(`${where}: "tease" should be a line or two of text`);
    const summary = raw.summary;
    if (summary !== undefined && !(Array.isArray(summary) && summary.every(str)))
        out.push(`${where}: "summary" should be a list of points`);
    const plate = raw.plate;
    if (plate !== undefined) {
        if (typeof plate !== 'object' || plate === null)
            out.push(`${where}: "plate" should be an object`);
        else {
            if (!str(plate.draw) || !plate.draw)
                out.push(`${where}: a plate needs "draw", the id of its drawing`);
            if (!str(plate.title) || !plate.title.trim())
                out.push(`${where}: a plate needs a "title"`);
            if (!Array.isArray(plate.keep) || !plate.keep.every(str) || plate.keep.length < 1 || plate.keep.length > 5)
                out.push(`${where}: a plate's "keep" should be one to five lines`);
            if (plate.story !== undefined && !str(plate.story))
                out.push(`${where}: a plate's "story" should be a line of text`);
            if (plate.options !== undefined && (typeof plate.options !== 'object' || plate.options === null || Array.isArray(plate.options)))
                out.push(`${where}: a plate's "options" should be an object`);
        }
    }
    raw.parts.forEach((p, i) => {
        const at = `${where}, part ${i + 1}`;
        const part = p;
        if (!part || !str(part.title))
            out.push(`${at}: "title" should be text`);
        if (!part || !Array.isArray(part.blocks))
            return void out.push(`${at}: "blocks" should be a list`);
        part.blocks.forEach((b, j) => {
            const block = (b ?? {});
            const bat = `${at}, block ${j + 1}`;
            if (!BLOCK_TYPES.includes(block.type)) {
                out.push(`${bat}: "type" should be one of ${BLOCK_TYPES.join(', ')}`);
            }
            else if (block.type === 'text') {
                if (!str(block.text))
                    out.push(`${bat}: a text block needs "text"`);
                if (block.audio !== undefined && !AUDIO_TAGS.includes(block.audio))
                    out.push(`${bat}: "audio" should be one of ${AUDIO_TAGS.join(', ')}`);
                if (block.say !== undefined && !(str(block.say) && block.say.trim()))
                    out.push(`${bat}: "say" should be the words to speak`);
                if (block.say !== undefined && (block.audio === 'figure'))
                    out.push(`${bat}: "say" on a figure paragraph is never spoken`);
                if (block.audio === 'figure' && !part.blocks.some((x) => DIAGRAM_TYPES.includes(x?.type)))
                    out.push(`${bat}: a "figure" paragraph needs a figure in its part`);
            }
            else if (block.type === 'key_ideas') {
                if (!str(block.title) || !Array.isArray(block.points) || !block.points.every(str))
                    out.push(`${bat}: key_ideas needs a "title" and a list of "points"`);
            }
            else {
                if (!str(block.id) || !block.id)
                    out.push(`${bat}: a ${block.type} needs an "id"`);
                if (!str(block.caption))
                    out.push(`${bat}: a ${block.type} needs a "caption"`);
                if (block.aspect_ratio !== undefined && !(typeof block.aspect_ratio === 'number' && block.aspect_ratio > 0))
                    out.push(`${bat}: "aspect_ratio" should be a number above 0`);
                if (block.lab !== undefined && typeof block.lab !== 'boolean')
                    out.push(`${bat}: "lab" should be true or false`);
                if (block.guide !== undefined && typeof block.guide !== 'boolean')
                    out.push(`${bat}: "guide" should be true or false`);
                else if (block.guide === true && block.type === 'quiz')
                    out.push(`${bat}: a quiz cannot go in the field guide`);
            }
        });
    });
    return out;
}
export const REF_BLOCK_TYPES = ['text', 'terms', 'table', 'steps', 'interactive_diagram', 'diagram', 'glossary'];
/** Whether a value read from JSON looks like a reference file: an object with `sections`. */
export const isReferenceShaped = (v) => typeof v === 'object' && v !== null && Array.isArray(v.sections);
/**
 * What is wrong with a reference file read from JSON, in words: sections
 * missing their words, blocks with no type, or Didactics' own blocks missing
 * the fields they need. A type Didactics does not know is taken as the
 * course's own; reference.ts referenceProblems checks those against the course.
 */
export function referenceShapeProblems(raw, where) {
    if (!isReferenceShaped(raw))
        return [`${where}: not a reference file (no "sections" list)`];
    const out = [];
    const str = (v) => typeof v === 'string';
    const strs = (v) => Array.isArray(v) && v.every(str);
    raw.sections.forEach((s, i) => {
        const sec = (s ?? {});
        const at = `${where}, section ${str(sec.id) ? `"${sec.id}"` : i + 1}`;
        for (const k of ['id', 'title', 'summary'])
            if (!str(sec[k]))
                out.push(`${at}: "${k}" should be text`);
        if (sec.lesson !== undefined && !str(sec.lesson))
            out.push(`${at}: "lesson" should be a lesson's id`);
        if (!Array.isArray(sec.blocks))
            return void out.push(`${at}: "blocks" should be a list`);
        sec.blocks.forEach((b, j) => {
            const block = (b ?? {});
            const bat = `${at}, block ${j + 1}`;
            if (!str(block.type) || !block.type)
                return void out.push(`${bat}: a block needs a "type"`);
            switch (block.type) {
                case 'text':
                    if (!str(block.text))
                        out.push(`${bat}: a text block needs "text"`);
                    break;
                case 'terms':
                    if (!Array.isArray(block.items) || !block.items.every((t) => t && str(t.term) && str(t.means)))
                        out.push(`${bat}: terms needs "items", each a "term" and what it "means"`);
                    break;
                case 'table':
                    if (!strs(block.columns) || !Array.isArray(block.rows) || !block.rows.every(strs))
                        out.push(`${bat}: a table needs "columns" and "rows", lists of text`);
                    else if (block.rows.some((r) => r.length !== block.columns.length))
                        out.push(`${bat}: every row should have one entry per column`);
                    break;
                case 'steps':
                    if (!strs(block.items))
                        out.push(`${bat}: steps needs "items", a list of text`);
                    break;
                case 'interactive_diagram':
                case 'diagram':
                    if (!str(block.id) || !block.id)
                        out.push(`${bat}: a ${block.type} needs an "id"`);
                    if (!str(block.caption))
                        out.push(`${bat}: a ${block.type} needs a "caption"`);
                    break;
            }
        });
    });
    return out;
}
