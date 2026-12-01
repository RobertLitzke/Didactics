// The build every lesson app shares. The app is inlined into dist/index.html
// (JS, CSS and fonts), so the page works from file:// and from a GitHub Pages
// sub-path; photos and other large files sit next to it, and the service
// worker downloads all of them when it installs, so the installed app works
// offline from then on. The same page is also written under a second name, the
// one-file copy that the settings page offers to download, and optionally a
// third time with every large file inlined, a bigger copy that needs no
// connection at all.

import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import type { Plugin, UserConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { COURSE_FILES_CACHE, OFFLINE_LIST } from './offline.ts';
import { READING_BOOT } from './reading-boot.ts';

export { COURSE_FILES_CACHE, OFFLINE_LIST };

/** Which build a page is: the commit it was built from and when, shown as __APP_BUILD__. */
export interface BuildStamp {
  /** The commit's short sha, or "local" outside a git checkout. */
  sha: string;
  /** When it was built, as an ISO time. */
  time: string;
}

/** The commit `dir` is checked out at (GITHUB_SHA on GitHub Actions) and the time now. */
export function buildStamp(dir: string): BuildStamp {
  let sha = process.env.GITHUB_SHA ?? '';
  if (!sha) {
    try {
      sha = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    } catch {
      sha = 'local';
    }
  }
  return { sha: sha.slice(0, 7), time: new Date().toISOString() };
}

/**
 * Writes dist/index.html again as dist/`name`. A second name, so the browser
 * saves it as a file rather than opening the app, and so it is not the page
 * the service worker serves.
 */
export function oneFileCopy(root: string, name: string): Plugin {
  return {
    name: 'one-file-copy',
    apply: 'build',
    closeBundle() {
      const out = resolve(root, 'dist');
      copyFileSync(resolve(out, 'index.html'), resolve(out, name));
    },
  };
}

/** The module a course imports for the words in its code: `import('virtual:didactics/code-text')`. */
export const CODE_TEXT_MODULE = 'virtual:didactics/code-text';

/**
 * Serves CODE_TEXT_MODULE: every string that reads as words in the source
 * files under `dirs` (code-text.ts), as a table the course file carries.
 * Import it with a dynamic import(), so the table is its own chunk, loaded
 * only when someone downloads the course.
 */
export function codeTextModule(root: string, dirs: string[]): Plugin {
  const id = `\0${CODE_TEXT_MODULE}`;
  return {
    name: 'didactics-code-text',
    resolveId: (source) => (source === CODE_TEXT_MODULE ? id : null),
    async load(source) {
      if (source !== id) return null;
      const { codeTable, readSources } = await import('./code-scan.ts');
      const sources = readSources(root, dirs);
      for (const path of Object.keys(sources)) this.addWatchFile(resolve(root, path));
      return `export default ${JSON.stringify(codeTable(sources))};`;
    },
  };
}

/** The module a course imports for the site's encyclopedia: import it as the default export of ENCYCLOPEDIA_MODULE. */
export const ENCYCLOPEDIA_MODULE = 'virtual:didactics/encyclopedia';

/**
 * The encyclopedia's data (encyclopedia.ts EncyclopediaData): every JSON file
 * in `dir`, by path "encyclopedia/<name>.json", and every course in a folder
 * of `courses` that has a course.json: its title, icon, save key and lessons'
 * titles. With `bridges`, a JSON file holding the site's bridges (an array, or
 * an object whose `bridges` is one, such as a catalog's map), those too.
 */
export function readEncyclopedia(dir: string, courses: string, bridges?: string): { files: Record<string, unknown>; courses: Record<string, { title: string; subtitle?: string; summary?: string; icon?: string; lessonPath?: string; save?: string; lessons: Record<string, string> }>; bridges?: unknown[] } {
  const files: Record<string, unknown> = {};
  if (existsSync(dir)) {
    for (const f of readdirSync(dir).filter((n) => n.endsWith('.json')).sort()) files[`encyclopedia/${f}`] = JSON.parse(readFileSync(join(dir, f), 'utf8'));
  }
  const out: Record<string, { title: string; subtitle?: string; summary?: string; icon?: string; lessonPath?: string; save?: string; lessons: Record<string, string> }> = {};
  for (const folder of readdirSync(courses).sort()) {
    const meta = join(courses, folder, 'course.json');
    if (!existsSync(meta)) continue;
    const c = JSON.parse(readFileSync(meta, 'utf8')) as { title: string; subtitle?: string; summary?: string; icon?: string; lessons?: string; lessonPath?: string; save?: string };
    const lessons: Record<string, string> = {};
    const ldir = c.lessons ? join(courses, folder, c.lessons) : '';
    if (ldir && existsSync(ldir)) {
      for (const f of readdirSync(ldir).filter((n) => n.endsWith('.json')).sort()) {
        const l = JSON.parse(readFileSync(join(ldir, f), 'utf8')) as { id?: string; title?: string };
        if (l.id && l.title) lessons[l.id] = l.title;
      }
    }
    out[folder] = { title: c.title, ...(c.subtitle ? { subtitle: c.subtitle } : {}), ...(c.summary ? { summary: c.summary } : {}), icon: c.icon?.replace(/^public\//, ''), ...(c.lessonPath ? { lessonPath: c.lessonPath } : {}), ...(c.save ? { save: c.save } : {}), lessons };
  }
  if (!bridges) return { files, courses: out };
  const raw: unknown = JSON.parse(readFileSync(bridges, 'utf8'));
  const list = Array.isArray(raw) ? raw : (raw as { bridges?: unknown[] }).bridges ?? [];
  return { files, courses: out, bridges: list };
}

/** Serves ENCYCLOPEDIA_MODULE from readEncyclopedia(`dir`, `courses`, `bridges`), all relative to `root`. */
export function encyclopediaModule(root: string, dir: string, courses: string, bridges?: string): Plugin {
  const id = `\0${ENCYCLOPEDIA_MODULE}`;
  return {
    name: 'didactics-encyclopedia',
    resolveId: (source) => (source === ENCYCLOPEDIA_MODULE ? id : null),
    load(source) {
      if (source !== id) return null;
      const d = resolve(root, dir);
      const b = bridges ? resolve(root, bridges) : undefined;
      const data = readEncyclopedia(d, resolve(root, courses), b);
      for (const f of Object.keys(data.files)) this.addWatchFile(join(d, f.slice('encyclopedia/'.length)));
      if (b) this.addWatchFile(b);
      return `export default ${JSON.stringify(data)};`;
    },
  };
}

/** Media types for the files an offline copy may inline. */
const TYPES: Record<string, string> = {
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
};

/** A glob as workbox reads it (`*` within a folder, `{a,b}`) as a RegExp. */
export function globRegExp(glob: string): RegExp {
  const body = glob
    .replace(/[.+^$()|[\]\\]/g, '\\$&')
    .replace(/\*/g, '[^/]*')
    .replace(/\{([^}]*)\}/g, (_, alts: string) => `(${alts.split(',').join('|')})`);
  return new RegExp(`^${body}$`);
}

/** Every file under `dir`, as a path relative to it with forward slashes. */
function filesUnder(dir: string, prefix = ''): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
    d.isDirectory() ? filesUnder(join(dir, d.name), `${prefix}${d.name}/`) : [`${prefix}${d.name}`],
  );
}

/**
 * Writes dist/index.html again as dist/`name`, with every file matching
 * `globs` inlined as a data URI in window.__LESSON_FILES__, keyed by its path.
 * Didactics' asset() looks there first, so this copy needs no connection.
 * The classic script runs before the app's module script, which waits for the
 * page to finish parsing.
 */
export function offlineCopy(root: string, name: string, globs: string[]): Plugin {
  return {
    name: 'offline-copy',
    apply: 'build',
    closeBundle() {
      const out = resolve(root, 'dist');
      const tests = globs.map(globRegExp);
      const files: Record<string, string> = {};
      for (const f of filesUnder(out).sort()) {
        const type = TYPES[extname(f).toLowerCase()];
        if (!type || !tests.some((t) => t.test(f))) continue;
        files[f] = `data:${type};base64,${readFileSync(join(out, f)).toString('base64')}`;
      }
      const script = `<script>window.__LESSON_FILES__=${JSON.stringify(files)}</script>`;
      const html = readFileSync(resolve(out, 'index.html'), 'utf8');
      writeFileSync(resolve(out, name), html.replace('</body>', () => `${script}\n</body>`));
    },
  };
}

/**
 * Writes dist/offline.json: every file matching `globs` under dist/, so the
 * page can save them for offline on request (offline.ts saveForOffline) on a
 * site whose worker does not precache a course's large files.
 */
export function offlineList(root: string, globs: string[], name = OFFLINE_LIST): Plugin {
  return {
    name: 'offline-list',
    apply: 'build',
    closeBundle() {
      const out = resolve(root, 'dist');
      const tests = globs.map(globRegExp);
      const files = filesUnder(out).filter((f) => tests.some((t) => t.test(f))).sort();
      writeFileSync(resolve(out, name), JSON.stringify(files));
    },
  };
}

/**
 * The workbox route a site's service worker serves course files from: a
 * course's photos, maps and data folders, cached as they are first fetched
 * (and filled all at once by offline.ts saveForOffline), in the course-files
 * cache. For the site's `workbox.runtimeCaching`.
 */
export function courseFilesRoute() {
  return {
    urlPattern: /\/(photos|maps|data)\/[^/?#]+$/,
    handler: 'CacheFirst' as const,
    options: { cacheName: COURSE_FILES_CACHE, cacheableResponse: { statuses: [0, 200] } },
  };
}

/**
 * Inlines public/icons/icon.svg, the favicon, as a data URI in the built page,
 * so the one-file copy keeps its tab icon when opened from file://.
 */
export function inlineFavicon(root: string): Plugin {
  const file = resolve(root, 'public', 'icons', 'icon.svg');
  return {
    name: 'inline-favicon',
    apply: 'build',
    transformIndexHtml(html) {
      if (!existsSync(file)) return html;
      const uri = `data:image/svg+xml,${encodeURIComponent(readFileSync(file, 'utf8'))}`;
      return html.replace(/href="\.\/icons\/icon\.svg"/, `href="${uri}"`);
    },
  };
}

/**
 * Puts reading.ts's boot script first in the page's <head>, so the reader's
 * text size and look (Course, Paper, Night) are on <html> before the first
 * paint. lessonApp adds it; a page built otherwise, such as a site's catalog,
 * adds it itself.
 */
export function readingBoot(): Plugin {
  return {
    name: 'didactics-reading-boot',
    transformIndexHtml: () => [{ tag: 'script', children: READING_BOOT, injectTo: 'head-prepend' }],
  };
}

export interface LessonAppOptions {
  /** The folder vite.config.ts is in. */
  root: string;
  /** The app's version, shown as __APP_VERSION__. The build's commit and time are __APP_BUILD__ (buildStamp). */
  version: string;
  /** Dev server port; the preview server gets the next one. */
  port: number;
  /** The one-file copy's name, such as "clouds.html". */
  oneFile: string;
  /**
   * The name of a bigger one-file copy with every `precache` file inlined, such
   * as "clouds-offline.html", for a page that works with no connection at all.
   */
  offlineFile?: string;
  /**
   * The manifest. `id` is what the browser knows an installed app by; it
   * defaults to start_url. Changing it makes the browser treat the app as a
   * new one, which is how to get past an install the browser remembers but
   * the phone no longer has. `icons` are listed after the three PNGs every app
   * has (public/icons/icon-192.png, icon-512.png, icon-512-maskable.png), such
   * as an SVG: `{ src: 'icons/icon.svg', sizes: 'any', type: 'image/svg+xml' }`.
   */
  manifest: { name: string; short_name: string; description: string; theme_color: string; background_color?: string; id?: string; icons?: ManifestIcon[] };
  /**
   * The course's large files, as globs under dist/: a poster, 'photos/*.webp',
   * 'maps/*'. Listed in dist/offline.json for Settings' Offline section. A
   * course on its own has its worker download them when it installs (a file
   * whose contents have not changed is not downloaded again by a new version);
   * on a site (`inSite`) they are fetched as read and saved on request.
   */
  precache?: string[];
  /**
   * The folders whose source files' words the course file carries
   * (codeTextModule), from `root`; `false` for none. Defaults to ['src'].
   */
  codeText?: string[] | false;
  /**
   * The course is one of several on a site, in a folder under the site's
   * root, and the site's own build writes the one service worker and manifest
   * for all of them. The page registers ../sw.js with the root as its scope
   * and links ../manifest.webmanifest; the site's build leaves out the sw.js
   * and manifest this build still writes for itself.
   */
  inSite?: boolean;
  /**
   * The site's encyclopedia, served as ENCYCLOPEDIA_MODULE: `dir`, the folder
   * of its files, and `courses`, the folder holding every course's folder,
   * both relative to `root` (in a site of courses, "../../encyclopedia" and "..").
   * `bridges`, a JSON file of the site's bridges between courses (bridges.ts),
   * puts each bridge in the trees of the two courses it joins.
   */
  encyclopedia?: { dir: string; courses: string; bridges?: string };
}

/** An icon in the web app manifest, with `src` relative to the built page. */
export interface ManifestIcon {
  src: string;
  sizes: string;
  type?: string;
  purpose?: string;
}

/** The whole Vite config for a lesson app. */
export function lessonApp(o: LessonAppOptions): UserConfig {
  const { icons = [], ...manifest } = o.manifest;
  return {
    // Relative, so index.html works from file:// and from a GitHub Pages sub-path.
    base: './',
    server: { port: o.port, strictPort: true },
    preview: { port: o.port + 1, strictPort: true },
    define: { __APP_VERSION__: JSON.stringify(o.version), __APP_BUILD__: JSON.stringify(buildStamp(o.root)) },
    // Didactics ships TypeScript source; Vite compiles it with the app's own
    // files rather than pre-bundling it as a dependency.
    optimizeDeps: { exclude: ['didactics'] },
    build: { target: 'es2022' },
    plugins: [
      viteSingleFile(),
      o.codeText === false ? null : codeTextModule(o.root, o.codeText ?? ['src']),
      o.encyclopedia ? encyclopediaModule(o.root, o.encyclopedia.dir, o.encyclopedia.courses, o.encyclopedia.bridges) : null,
      inlineFavicon(o.root),
      readingBoot(),
      oneFileCopy(o.root, o.oneFile),
      o.offlineFile ? offlineCopy(o.root, o.offlineFile, o.precache ?? []) : null,
      o.precache?.length ? offlineList(o.root, o.precache) : null,
      VitePWA({
        ...(o.inSite ? { buildBase: '../', scope: '../' } : {}),
        registerType: 'prompt',
        injectRegister: null, // registered by hand, with Didactics' update.ts
        // The glob below already lists the icons; left on, the plugin lists them
        // a second time without a revision and workbox refuses the conflict.
        includeManifestIcons: false,
        workbox: {
          // A course on its own keeps its large files from the start; on a
          // site, the site's worker leaves them to the Save button (courseFilesRoute).
          globPatterns: ['index.html', ...(o.precache?.length ? [...(o.inSite ? [] : o.precache), OFFLINE_LIST] : []), 'icons/*.{png,svg}'],
          inlineWorkboxRuntime: true,
          navigateFallback: 'index.html',
          cleanupOutdatedCaches: true,
          // Photos are well under this; the inlined page is the largest file.
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          // Nothing here has a hashed name, so every file gets a revision.
          dontCacheBustURLsMatching: /^(?!)/,
        },
        manifest: {
          ...manifest,
          background_color: manifest.background_color ?? manifest.theme_color,
          display: 'standalone',
          orientation: 'portrait',
          start_url: '.',
          scope: '.',
          icons: [
            { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
            { src: 'icons/icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
            ...icons,
          ],
        },
        devOptions: { enabled: false },
      }),
    ],
  };
}
