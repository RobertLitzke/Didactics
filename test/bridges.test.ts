// @vitest-environment happy-dom
// Bridges between courses: where each forks in a course's tree, and the hint
// of how ready the reader is on both sides, read from each course's save.

import { describe, expect, it } from 'vitest';
import { bridgeFork, bridgeForks, bridgeProblems, bridgesHere, savedPassed, sideHint, type BridgeSite } from '../src/bridges';
import { courseHome } from '../src/app';
import { emptyProgress, finishLesson } from '../src/progress';
import { createStore } from '../src/store';
import type { Lesson } from '../src/lesson';

const SITE: BridgeSite = {
  courses: {
    soil: { title: 'Dirt', save: 'dirt.save', lessons: { grit: 'Grit', water: 'Water', worms: 'Worms' } },
    rocks: { title: 'Geology', lessons: { layers: 'Layers', sand: 'Sand', ice: 'Ice' } },
  },
  bridges: [{
    id: 'rock-soil', title: 'From rock to soil', between: ['rocks', 'soil'], promise: 'Weathering and loess.',
    in: { soil: { after: 'grit' }, rocks: { after: 'sand', needs: ['layers', 'sand'] } },
    lessons: [{ id: 'rot', title: 'How rock rots' }, { id: 'loess', title: 'Soil on the wind' }],
  }, {
    id: 'elsewhere', title: 'Not here', between: ['rocks', 'sky'], promise: '', in: { rocks: { after: 'ice' } }, lessons: [{ id: 'q', title: 'Q' }],
  }],
};

const storage = (saves: Record<string, unknown>) => ({ getItem: (k: string) => (k in saves ? JSON.stringify(saves[k]) : null) });

describe('bridges', () => {
  it('reads another course\'s save, and counts nothing from a missing or broken one', () => {
    const s = storage({ 'geo.save': { v: 1, lessons: { layers: { done: true }, sand: { skipped: true }, ice: { done: false } } } });
    const p = savedPassed('geo.save', s);
    expect([p('layers'), p('sand'), p('ice')]).toEqual([true, true, false]);
    expect(savedPassed('none', s)('layers')).toBe(false);
    expect(savedPassed('bad', { getItem: () => '{not json' })('layers')).toBe(false);
    expect(savedPassed('x', { getItem: () => { throw new Error('blocked'); } })('layers')).toBe(false);
  });

  it('places a bridge in each course it joins and says how ready the reader is on both sides', () => {
    const here = bridgesHere(SITE, 'soil', (id) => id === 'grit', (f) => (id) => f === 'rocks' && id === 'layers');
    expect(here.map((b) => b.bridge.id)).toEqual(['rock-soil']);
    const [b] = here;
    expect(b.after).toBe('grit');
    expect(sideHint(b.here)).toEqual({ mark: '✓', ready: true, text: 'Dirt: ready' });
    expect(sideHint(b.there)).toEqual({ mark: '◐', ready: false, text: 'Geology: better after Sand' });
    expect(b.lessons.every((l) => !l.href && !l.done)).toBe(true);
    const none = bridgesHere(SITE, 'soil', () => false, () => () => false)[0];
    expect(sideHint(none.there).mark).toBe('○');
    expect(sideHint(none.there).text).toBe('Geology: better after Layers and Sand');
    expect(bridgesHere(SITE, 'rocks', () => false, () => () => false).map((b) => b.bridge.id)).toEqual(['rock-soil', 'elsewhere']);
  });

  it('opens a written bridge\'s lessons in its own folder and counts them done from its save', () => {
    const site: BridgeSite = { ...SITE, courses: { ...SITE.courses, bridge: { title: 'From rock to soil', lessonPath: '/l', lessons: { rot: 'How rock rots' } } }, bridges: [{ ...SITE.bridges![0], folder: 'bridge' }] };
    const [b] = bridgesHere(site, 'soil', () => true, (f) => (id) => f === 'bridge' && id === 'rot');
    expect(b.lessons.map((l) => [l.href, l.done])).toEqual([['../bridge/#/l/rot', true], [undefined, false]]);
    const fork = bridgeFork(b, site);
    expect(fork.querySelector('.tree-pill-count')!.textContent).toBe('1/2');
    // Written, so not dashed as one in preparation.
    expect(fork.classList.contains('is-coming')).toBe(false);
    expect(fork.querySelector<HTMLAnchorElement>('.tree-rail a')!.getAttribute('href')).toBe('../bridge/#/l/rot');
  });

  it('draws a fork with a pill, the hint always shown, links to the other course\'s lessons, and a rail that opens', () => {
    const [b] = bridgesHere(SITE, 'soil', () => true, () => () => false);
    const fork = bridgeFork(b, SITE);
    expect(fork.classList.contains('tree-bridge')).toBe(true);
    expect(fork.querySelector('.tree-pill-title')!.textContent).toContain('From rock to soil');
    expect(fork.querySelector('.tree-pill-promise')!.textContent).toBe('A bridge with Geology. Weathering and loess.');
    expect(fork.querySelector('.tree-pill-count')!.textContent).toBe('Soon');
    expect(fork.classList.contains('is-coming')).toBe(true);
    const lines = [...fork.querySelectorAll('.bridge-ready li')].map((li) => li.textContent);
    expect(lines).toEqual(['Dirt: ready', 'Geology: better after Layers and Sand']);
    expect([...fork.querySelectorAll<HTMLElement>('.bridge-mark')].map((m) => m.dataset.mark)).toEqual(['all', 'none']);
    expect([...fork.querySelectorAll('.bridge-ready a')].map((a) => a.getAttribute('href'))).toEqual(['../rocks/#/lesson/layers', '../rocks/#/lesson/sand']);
    const rail = fork.querySelector<HTMLElement>('.tree-rail')!;
    expect(rail.hidden).toBe(true);
    expect(rail.querySelectorAll('.is-coming')).toHaveLength(2);
    fork.querySelector<HTMLButtonElement>('.tree-pill')!.click();
    expect(rail.hidden).toBe(false);
  });

  it('forks in the course home after its trunk lesson, or at the trunk\'s end', () => {
    const lesson = (id: string, n: number, branch?: string) => ({ id, n, title: id, teaches: '', parts: [{ blocks: [] }], ...(branch ? { branch } : {}) }) as unknown as Lesson;
    const lessons = [lesson('grit', 1), lesson('water', 2), lesson('side', 101, 'x')];
    const site: BridgeSite = { ...SITE, bridges: [SITE.bridges![0], { ...SITE.bridges![0], id: 'late', in: { soil: { after: 'nowhere' } } }] };
    localStorage.clear();
    const store = createStore({ key: 'dirt.save', empty: () => emptyProgress('metric'), migrate: (r) => r as ReturnType<typeof emptyProgress> });
    store.update((s) => finishLesson(s, 'grit', 1, 1, new Date(0)));
    const root = el();
    courseHome({ title: 'Dirt', lessons, branches: [{ id: 'x', title: 'X', promise: '', from: 'water' }], store, bridges: { site, course: 'soil' } })(root, { replace: () => {} } as never);
    const items = [...root.querySelectorAll('.tree > li')].map((li) => (li as HTMLElement).dataset.lesson ?? (li as HTMLElement).dataset.bridge ?? 'branch');
    expect(items).toEqual(['grit', 'rock-soil', 'water', 'branch', 'late']);
  });

  it('gives a home of the course\'s own its forks by lesson', () => {
    const forks = bridgeForks({ site: SITE, course: 'rocks', trunk: [{ id: 'layers' }, { id: 'sand' }], passed: () => false, passedIn: () => () => false });
    expect(forks('sand').map((f) => f.dataset.bridge)).toEqual(['rock-soil', 'elsewhere']);
    expect(forks('layers')).toEqual([]);
  });

  it('reports bridges that name lessons a course does not have', () => {
    expect(bridgeProblems(SITE)).toEqual([]);
    const bad: BridgeSite = { ...SITE, bridges: [{ id: 'b', title: 'B', between: ['soil', 'rocks'], promise: '', in: { soil: { after: 'mud' }, sky: { after: 'x' } } }] };
    expect(bridgeProblems(bad)).toEqual(['bridge b: soil has no lesson mud', 'bridge b: placed in sky, which it does not join', 'bridge b: placed in a course but has no lessons']);
  });
});

function el(): HTMLElement {
  return document.createElement('div');
}

describe('the build\'s bridges', () => {
  it('serves the site\'s bridges and each course\'s save key with the encyclopedia', async () => {
    const { mkdtempSync, mkdirSync, writeFileSync } = await import('node:fs');
    const { join } = await import('node:path');
    const { tmpdir } = await import('node:os');
    const { readEncyclopedia } = await import('../src/vite');
    const root = mkdtempSync(join(tmpdir(), 'bridges-'));
    mkdirSync(join(root, 'soil', 'lessons'), { recursive: true });
    writeFileSync(join(root, 'soil', 'course.json'), JSON.stringify({ title: 'Dirt', save: 'dirt.save', lessons: 'lessons' }));
    writeFileSync(join(root, 'soil', 'lessons', 'grit.json'), JSON.stringify({ id: 'grit', title: 'Grit' }));
    writeFileSync(join(root, 'map.json'), JSON.stringify({ courses: {}, bridges: [{ id: 'b', title: 'B' }] }));
    const data = readEncyclopedia(join(root, 'none'), root, join(root, 'map.json'));
    expect(data.courses.soil).toMatchObject({ title: 'Dirt', save: 'dirt.save', lessons: { grit: 'Grit' } });
    expect(data.bridges).toEqual([{ id: 'b', title: 'B' }]);
    expect(readEncyclopedia(join(root, 'none'), root).bridges).toBeUndefined();
  });
});
