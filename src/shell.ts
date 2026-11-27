// The frame around every page: a top bar with the app's wordmark on the left
// and a dropdown menu of its pages on the right, which shows the current
// page's name and opens a short list, so more pages can join without crowding
// the bar. Pages on which the bar would be in the way (a lesson fills the
// screen) hide it. Its styles are in kit.css (.topbar, .wordmark, .navmenu).
//
// Use the pieces on their own (pageMenu, topBar) or all of it (appShell):
//
//   const shell = appShell({ mount: document.getElementById('app')!, title: 'Levers', subtitle: 'How a long handle helps',
//     mark: el('img.logo', { src: 'icons/icon.svg', alt: '' }),
//     nav: [{ path: '/home', label: 'Home' }, { path: '/settings', label: 'Settings' }], fullScreen: (p) => p.startsWith('/lesson/') });
//   new Router(shell.outlet, { before: shell.before }).add(…).start('/home');

import { el, type Child } from './dom';
import { readingButton } from './reading';

export interface NavLink {
  /** The route, such as "/quiz"; it is "here" for any path that starts with it. */
  path: string;
  label: string;
  /**
   * A page outside the app instead of a route, such as "../" for the catalog of
   * every course on the site. Never marked as the current page.
   */
  href?: string;
}

export interface PageMenu {
  node: HTMLDetailsElement;
  /**
   * The same pages as a row of tabs, for a wide screen; kit.css shows it
   * instead of the dropdown from 960px when it sits just before `node`.
   */
  tabs: HTMLElement;
  /** Show `path` as the current page. */
  mark: (path: string) => void;
}

/**
 * The dropdown of pages. It closes when a page is picked or on a tap elsewhere.
 * `foot` goes under the pages, such as versionFoot().
 */
export function pageMenu(links: readonly NavLink[], fallback = 'Menu', foot?: Child): PageMenu {
  const anchors = links.map((l) => el(l.href ? 'a.away' : 'a', { href: l.href ?? `#${l.path}` }, l.label));
  const tabLinks = links.map((l) => el(l.href ? 'a.away' : 'a', { href: l.href ?? `#${l.path}` }, l.label));
  const tabs = el('nav.navtabs', { 'aria-label': 'Pages' }, tabLinks);
  const current = el('span');
  const node = el('details.navmenu', {}, el('summary', {}, current), el('nav', {}, anchors, foot ?? null)) as HTMLDetailsElement;
  node.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('a')) node.open = false;
  });
  document.addEventListener('pointerdown', (e) => {
    if (node.open && !node.contains(e.target as Node)) node.open = false;
  });
  const mark = (path: string) => {
    for (const set of [anchors, tabLinks]) set.forEach((a, i) => a.classList.toggle('here', !links[i].href && path.startsWith(links[i].path)));
    current.textContent = links.find((l) => !l.href && path.startsWith(l.path))?.label ?? fallback;
    node.open = false;
  };
  return { node, tabs, mark };
}

/** What versionFoot shows. */
export interface VersionFootOptions {
  /** The first line, such as "Clouds 0.4 beta". */
  version: string;
  /** The build, as buildStamp() in didactics/vite gives it; left out, "Dev build". */
  build?: { sha: string; time: string };
  /**
   * Looks for a new version, for a "Check for updates" button; it resolves to
   * the words to show beside it, such as "Up to date". Left out, no button.
   */
  check?: () => Promise<string>;
}

/** "26 Nov, 18:30" in the reader's own time zone. */
function shortTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

/**
 * The version at the foot of the page menu: which release and which build is
 * running, so an installed app that has not taken a new deploy can be told
 * apart from one that has, and a button that looks for an update now.
 */
export function versionFoot(o: VersionFootOptions): HTMLElement {
  const build = o.build ? `Build ${o.build.sha}, ${shortTime(o.build.time)}` : 'Dev build';
  const said = el('span.menu-version-said', { role: 'status' });
  const button = o.check
    ? (el('button.menu-version-check', {
        type: 'button',
        onclick: () => {
          button!.disabled = true;
          said.textContent = 'Checking…';
          void o.check!()
            .then((words) => { said.textContent = words; })
            .catch(() => { said.textContent = 'Could not check'; })
            .finally(() => { button!.disabled = false; });
        },
      }, 'Check for updates') as HTMLButtonElement)
    : null;
  return el('div.menu-version', {}, el('strong', {}, o.version), el('span', {}, build), button, said);
}

export interface TopBarOptions {
  /** The app's name: words, or any node, such as a styled logotype. */
  title: Child;
  subtitle?: string;
  /** A logo before the title, such as an <img> or <svg>, inside the link home. */
  mark?: Child;
  home?: string;
}

/**
 * The bar itself: the wordmark (a link home: the mark, the title, the
 * subtitle) and whatever goes on the right, usually a pageMenu.
 */
export function topBar(o: TopBarOptions & { right?: Child }): HTMLElement {
  const words: Child[] = [o.title, o.subtitle ? el('span', {}, o.subtitle) : null];
  const href = `#${o.home ?? '/home'}`;
  // With a mark, the words stack beside it rather than under it.
  const wordmark = o.mark
    ? el('a.wordmark.with-mark', { href }, o.mark, el('div.wordmark-words', {}, words))
    : el('a.wordmark', { href }, words);
  return el('header.topbar', {}, wordmark, o.right ?? null);
}

export interface AppShellOptions extends TopBarOptions {
  /** The element the app fills, such as #app. */
  mount: HTMLElement;
  nav: readonly NavLink[];
  /** Pages shown without the bar; the body gets the class `in-lesson` on them. */
  fullScreen?: (path: string) => boolean;
  /** Under the pages in the dropdown, such as versionFoot(). */
  menuFoot?: Child;
  /**
   * The "Aa" button for text size and look (reading.ts), before the menu;
   * `more` links to more settings under it, such as the site's settings page.
   * On by default; false for none.
   */
  reading?: false | { more?: { href: string; label: string } };
}

export interface AppShell {
  header: HTMLElement;
  menu: PageMenu;
  /** Where the router puts each page. */
  outlet: HTMLElement;
  /** The router's `before` hook: marks the page in the menu, and hides the bar on full-screen pages. */
  before: (path: string) => void;
}

export function appShell(o: AppShellOptions): AppShell {
  const menu = pageMenu(o.nav, 'Menu', o.menuFoot);
  const reading = o.reading === false ? null : readingButton(o.reading);
  const header = topBar({ title: o.title, subtitle: o.subtitle, mark: o.mark, home: o.home, right: el('div.topbar-right', {}, reading, menu.tabs, menu.node) });
  const outlet = el('main');
  o.mount.replaceChildren(header, outlet);
  return {
    header,
    menu,
    outlet,
    before: (path) => {
      document.body.classList.toggle('in-lesson', o.fullScreen?.(path) ?? false);
      menu.mark(path);
      if (reading) reading.open = false;
    },
  };
}
