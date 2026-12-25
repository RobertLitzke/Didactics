// @vitest-environment happy-dom
// A course in one call (app.ts defineCourse), and a new course's files
// (scaffold.ts), which `didactics-course new` writes.

import { describe, expect, it } from 'vitest';
import { courseHome, courseStore, defineCourse } from '../src/app';
import { figure, frame } from '../src/figure';
import { lessonView, prose, type Lesson } from '../src/lesson';
import type { Store } from '../src/store';
import type { Progress } from '../src/progress';
import { courseId, scaffold, squarePng } from '../src/scaffold';
import { el } from '../src/dom';
import type { TreeBranch } from '../src/tree';

globalThis.IntersectionObserver ??= class { observe() {} disconnect() {} } as unknown as typeof IntersectionObserver;

const lesson = (id: string, n: number): Lesson => ({
  id, n, title: `Lesson about ${id}`, teaches: `What ${id} is`, summary: [],
  parts: [{ title: 'One', blocks: [{ type: 'text', text: 'Hi.' }, { type: 'interactive_diagram', id: 'push', caption: 'Push', task: 'Push', goal: 'far' }] }],
});
const push = figure(['far'], () => frame(100, 50).node);
const defineCourseLesson = (lessons: Lesson[], store: Store<Progress>) => lessonView({ lessons, figures: { push }, store, prose: (t) => prose(t, {}) });
const settle = () => new Promise((r) => setTimeout(r, 0));

describe('defineCourse', () => {
  it('boots a course from its lessons and figures, with Home, Settings and a lesson route', async () => {
    localStorage.clear();
    document.body.innerHTML = '<div id="app"></div>';
    location.hash = '';
    const files = { '/src/lessons/a.json': lesson('a', 1), '/src/lessons/b.json': lesson('b', 2) };
    const lessons = Object.values(files) as Lesson[];
    const course = defineCourse({ id: 'levers', title: 'Levers', lessons, figures: { push }, prose: (t) => prose(t, {}), text: { files } });
    await settle();

    expect([...document.querySelectorAll('.navmenu nav a')].map((o) => o.textContent)).toEqual(['Home', 'Field guide', 'Review', 'Settings']);
    expect(document.querySelector('.course-home h1')!.textContent).toBe('Levers');
    expect(document.querySelectorAll('.lesson-card')).toHaveLength(2);
    expect(document.querySelector('.btn-big')!.getAttribute('href')).toBe('#/lesson/a');

    course.router.navigate('/lesson/a');
    await settle();
    expect(document.body.classList.contains('in-lesson')).toBe(true);
    expect(document.querySelector('main')!.textContent).toContain('Lesson about a');

    course.router.navigate('/settings');
    await settle();
    expect(document.body.classList.contains('in-lesson')).toBe(false);
    const page = document.querySelector('main')!.textContent!;
    expect(page).toContain('Download the course');
    expect(document.querySelector('a[download="levers.html"]')).not.toBeNull();

    course.store.update((s) => ({ ...s, name: 'Ada' }));
    expect(JSON.parse(localStorage.getItem('levers.save')!).name).toBe('Ada');
    expect(course.text).toBeDefined();
  });

  it('places the course pages and the built-in ones in the menu it is given', async () => {
    document.body.innerHTML = '<div id="app"></div>';
    location.hash = '';
    defineCourse({
      id: 'menu', title: 'Menu', lessons: [lesson('a', 1)], figures: { push }, prose: (t) => prose(t, {}),
      pages: [{ path: '/lab', label: 'Lab', view: (root) => { root.textContent = 'The lab'; } }, { path: '/hidden', view: () => {} }],
      quiz: { deck: [], blurb: 'Cards.' },
      glossary: {},
      menu: ['/home', '/lab', '/quiz', '/glossary', '/settings'],
    });
    await settle();
    expect([...document.querySelectorAll('.navmenu nav a')].map((o) => o.textContent)).toEqual(['Home', 'Lab', 'Field guide', 'Review', 'Glossary', 'Settings']);
  });

  it('ends the menu with a link to the site\'s catalog, never marked as the page', async () => {
    document.body.innerHTML = '<div id="app"></div>';
    location.hash = '';
    defineCourse({ id: 'in-site', title: 'In a site', lessons: [lesson('a', 1)], figures: { push }, prose: (t) => prose(t, {}), catalog: { href: '../' } });
    await settle();
    const links = [...document.querySelectorAll('.navmenu nav a')];
    expect(links.map((o) => o.textContent)).toEqual(['Home', 'All courses', 'Field guide', 'Review', 'Settings']);
    expect(links[1].getAttribute('href')).toBe('../');
    expect(links[4].classList.contains('here')).toBe(false);
    expect(document.querySelector('.navmenu summary')!.textContent).toBe('Home');
  });

  it('makes a save, or takes the one it is given', () => {
    expect(courseStore('x').empty()).toMatchObject({ units: 'metric', lessons: {} });
    expect(courseStore('x', { units: 'imperial', fixedUnits: true }).empty()).toMatchObject({ units: 'imperial', fixedUnits: true });
    const given = courseStore('y');
    expect(courseStore('z', given).store).toBe(given.store);
  });

  it('home shows Again and the score for a finished lesson', () => {
    const { store } = courseStore('home');
    store.update((s) => ({ ...s, lessons: { a: { done: true, best: 2, of: 3 } } }) as typeof s);
    const root = document.createElement('div');
    courseHome({ title: 'T', lessons: [lesson('a', 1), lesson('b', 2)], store })(root, { params: {}, navigate: () => {}, replace: () => {} });
    expect(root.querySelector('.lesson-card')!.textContent).toContain('Check: 2 of 3');
    expect(root.querySelector('.lesson-card .btn')!.textContent).toBe('Again');
    // The lesson not done carries its effort badge; the done one does not.
    expect([...root.querySelectorAll('.lesson-card .effort')].map((e) => e.textContent)).toEqual(['~2 min · 1 lab']);
    expect(root.querySelector('.btn-big')!.textContent).toContain('lesson 2');
  });

  it('home opens a lesson whose needs are not done, and marks any lesson done or not done', () => {
    const { store } = courseStore('mark');
    const lessons = [lesson('a', 1), { ...lesson('b', 2), needs: ['a'] }, { ...lesson('c', 3), needs: ['a'] }];
    const root = document.createElement('div');
    const draw = () => {
      root.replaceChildren();
      courseHome({ title: 'T', lessons, store })(root, { params: {}, navigate: () => {}, replace: draw });
    };
    draw();
    const card = (id: string) => root.querySelector(`[data-lesson="${id}"] .lesson-card`)!;
    expect(card('c').querySelector('.lesson-go')!.getAttribute('href')).toBe('#/lesson/c');
    expect(card('c').textContent).toContain('Better after Lesson 1');
    const many = document.createElement('div');
    courseHome({ title: 'T', lessons: [lesson('a', 1), lesson('b', 2), lesson('d', 3), lesson('e', 4), { ...lesson('c', 5), needs: ['a', 'b', 'd'] }], store: courseStore('many').store })(many, { params: {}, navigate: () => {}, replace: () => {} });
    expect(many.querySelector('[data-lesson="c"] .lesson-card')!.textContent).toContain('Better after Lessons 1, 2 and 3');
    (card('c').querySelector('.lesson-mark') as HTMLButtonElement).click();
    expect(store.get().lessons.c).toMatchObject({ done: true, of: 0 });
    expect(card('c').textContent).toContain('Done');
    expect(card('c').querySelector('.lesson-mark')!.textContent).toBe('Mark not done');
    (card('c').querySelector('.lesson-mark') as HTMLButtonElement).click();
    expect(store.get().lessons.c).toBeUndefined();
  });

  it('a lesson can be marked done from its top, after a second tap, which opens every part', () => {
    const { store } = courseStore('mark-lesson');
    const root = document.createElement('div');
    const lessons = [lesson('a', 1)];
    let at = '';
    const view = defineCourseLesson(lessons, store);
    view(root, { params: { id: 'a' }, navigate: () => {}, replace: (p) => (at = p) });
    const btn = root.querySelector('.lesson-meta .lesson-mark') as HTMLButtonElement;
    expect(btn.textContent).toBe('Mark done');
    btn.click();
    // It asks first, and Cancel puts the line back as it was.
    expect(store.get().lessons.a?.done).toBeUndefined();
    (root.querySelector('.lesson-mark-no') as HTMLButtonElement).click();
    expect(root.querySelector('.lesson-meta .lesson-mark')!.textContent).toBe('Mark done');
    (root.querySelector('.lesson-meta .lesson-mark') as HTMLButtonElement).click();
    (root.querySelector('.lesson-mark-yes') as HTMLButtonElement).click();
    expect(store.get().lessons.a?.done).toBe(true);
    expect(at).toBe('/lesson/a');
  });
});

describe('the top of a lesson', () => {
  it('puts the course, the place and the title on a band, with the time it takes and no legend', () => {
    const { store } = courseStore('band');
    const root = document.createElement('div');
    const icon = el('img', { src: 'icons/icon.svg', alt: '' });
    const withNote = { ...lesson('a', 1), footnotes: { t: { kind: 'technical' as const, title: 'Term', text: 'A word.' } } };
    withNote.parts = [{ ...withNote.parts[0], blocks: [{ type: 'text', text: 'Hi[^t].' }, withNote.parts[0].blocks[1]] }];
    lessonView({ lessons: [withNote], figures: { push }, store, prose: (t, n) => prose(t, {}, n), course: 'Levers', mark: icon })(
      root, { params: { id: 'a' }, navigate: () => {}, replace: () => {} });
    const band = root.querySelector('.article-intro .lesson-band')!;
    expect(band.querySelector('.eyebrow')!.textContent).toBe('Levers · Lesson 1 of 1');
    expect(band.querySelector('h1')!.textContent).toBe('Lesson about a');
    // The icon is a copy, so the wordmark keeps its own.
    expect(band.querySelector('.lesson-band-mark img')).not.toBe(icon);
    expect(band.classList.contains('branch-band')).toBe(false);
    expect(root.querySelector('.lesson-meta-text')!.textContent).toMatch(/^~\d+ min · 1 lab · 1 part$/);
    expect(root.querySelector('.fn-legend')).toBeNull();
  });

  it('shades a branch lesson\'s band with the branch colour and names the branch with its kind', () => {
    const { store } = courseStore('band-branch');
    const root = document.createElement('div');
    const lessons = [lesson('a', 1), { ...lesson('s1', 2), branch: 'seattle', code: 'S1' }];
    const branches: TreeBranch[] = [{ id: 'seattle', title: 'Seattle', promise: '', from: 'a', color: 'var(--b-fir)', kind: 'local', prefix: 'S' }];
    lessonView({ lessons, branches, figures: { push }, store, prose: (t) => prose(t, {}), course: 'Geology' })(
      root, { params: { id: 's1' }, navigate: () => {}, replace: () => {} });
    const band = root.querySelector<HTMLElement>('.lesson-band')!;
    expect(band.classList.contains('branch-band')).toBe(true);
    expect(band.style.getPropertyValue('--branch')).toBe('var(--b-fir)');
    expect(band.querySelector('.eyebrow')!.textContent).toBe('Geology · Lesson S1');
    const chip = band.querySelector('.lesson-branch')!;
    expect(chip.textContent).toContain('Seattle');
    expect(chip.querySelector('.branch-glyph')!.getAttribute('aria-label')).toBe('Pacific Northwest');
  });
});

describe('the end of a part', () => {
  it('drops the line above Continue once the part is done, and keeps it while tasks wait', async () => {
    const { store } = courseStore('gate');
    const root = document.createElement('div');
    const plain = { ...lesson('a', 1), parts: [{ title: 'One', blocks: [{ type: 'text' as const, text: 'Hi.' }] }, { title: 'Two', blocks: [{ type: 'text' as const, text: 'Bye.' }] }] };
    lessonView({ lessons: [plain, lesson('b', 2)], figures: { push }, store, prose: (t) => prose(t, {}) })(root, { params: { id: 'a' }, navigate: () => {}, replace: () => {} });
    await settle();
    await settle();
    const btn = root.querySelector<HTMLButtonElement>('.gate .btn-big')!;
    expect(btn.disabled).toBe(false);
    expect(root.querySelector('.gate-hint')).toBeNull();
    const waiting = document.createElement('div');
    lessonView({ lessons: [lesson('b', 2)], figures: { push }, store, prose: (t) => prose(t, {}) })(waiting, { params: { id: 'b' }, navigate: () => {}, replace: () => {} });
    await settle();
    // It names the figure still to do, with a way back up to it.
    expect(waiting.querySelector('.gate-hint')!.textContent).toBe('Still to do: Push. Show me');
    const fig = waiting.querySelector<HTMLElement>('figure.has-task')!;
    let shown = false;
    fig.scrollIntoView = () => { shown = true; };
    waiting.querySelector<HTMLButtonElement>('.gate-show')!.click();
    expect(shown).toBe(true);
  });
});

describe('scaffold', () => {
  const files = scaffold({ id: 'levers', title: 'Levers', didactics: 'github:RobertLitzke/Didactics#abc' });

  it('writes everything a course needs before its first lesson', () => {
    for (const f of ['package.json', 'tsconfig.json', 'vite.config.ts', 'vitest.config.ts', 'index.html', 'src/main.ts', 'src/lessons/first.json',
      'src/figures/index.ts', 'test/content.test.ts', '.github/workflows/pages.yml', 'public/icons/icon-192.png', 'public/icons/icon-512-maskable.png']) {
      expect(files[f], f).toBeDefined();
    }
    expect(JSON.parse(files['package.json'] as string).dependencies.didactics).toBe('github:RobertLitzke/Didactics#abc');
    expect(files['src/main.ts']).toContain("defineCourse({\n  id: 'levers',");
    expect(files['vite.config.ts']).toContain("oneFile: 'levers.html'");
  });

  it('names a course from its title, and draws real PNGs', () => {
    expect(courseId('Levers & Pulleys')).toBe('levers-pulleys');
    const png = squarePng(2, '#ff0000');
    expect([...png.slice(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
  });
});
