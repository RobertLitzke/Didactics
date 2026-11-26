// @vitest-environment happy-dom
// The version at the foot of the page menu with its Check for updates button,
// and the build stamp lessonApp defines.

import { describe, expect, it, vi } from 'vitest';
import { el } from '../src/dom';
import { appShell, versionFoot } from '../src/shell';

vi.mock('vite-plugin-pwa', () => ({ VitePWA: (options: unknown) => ({ name: 'pwa-options', options }) }));

describe('versionFoot', () => {
  it('names the release and the build', () => {
    const foot = versionFoot({ version: 'Clouds 0.4 beta', build: { sha: 'abc1234', time: '2026-11-26T18:30:00.000Z' } });
    expect(foot.querySelector('strong')!.textContent).toBe('Clouds 0.4 beta');
    expect(foot.textContent).toContain('Build abc1234, ');
    expect(foot.querySelector('button')).toBeNull();
  });

  it('says "Dev build" with no stamp', () => {
    expect(versionFoot({ version: 'Clouds' }).textContent).toContain('Dev build');
  });

  it('shows what a check found', async () => {
    let done!: (w: string) => void;
    const foot = versionFoot({ version: 'Clouds', check: () => new Promise((r) => { done = r; }) });
    const button = foot.querySelector('button')!;
    button.click();
    const said = foot.querySelector('.menu-version-said')!;
    expect(said.textContent).toBe('Checking…');
    expect(button.disabled).toBe(true);
    done('Up to date');
    await new Promise((r) => setTimeout(r, 0));
    expect(said.textContent).toBe('Up to date');
    expect(button.disabled).toBe(false);
  });

  it('sits under the pages in the dropdown, and a tap on its button keeps the menu open', () => {
    const shell = appShell({ mount: el('div'), title: 'Dirt', nav: [{ path: '/home', label: 'Home' }], menuFoot: versionFoot({ version: 'Dirt 0.1', check: async () => 'Up to date' }) });
    const nav = shell.menu.node.querySelector('nav')!;
    expect(nav.lastElementChild!.matches('.menu-version')).toBe(true);
    expect(shell.menu.tabs.querySelector('.menu-version')).toBeNull();
    shell.menu.node.open = true;
    nav.querySelector('button')!.click();
    expect(shell.menu.node.open).toBe(true);
  });
});

describe('buildStamp', () => {
  it('gives a short sha and an ISO time, and lessonApp defines it', async () => {
    const { buildStamp, lessonApp } = await import('../src/vite');
    const stamp = buildStamp(process.cwd());
    expect(stamp.sha).toMatch(/^([0-9a-f]{7}|local)$/);
    expect(Number.isNaN(Date.parse(stamp.time))).toBe(false);
    const config = lessonApp({ root: process.cwd(), version: '1.0.0', port: 5000, oneFile: 'x.html', manifest: { name: 'X', short_name: 'X', description: '', theme_color: '#000' } });
    const defined = JSON.parse((config.define as Record<string, string>).__APP_BUILD__);
    expect(Object.keys(defined)).toEqual(['sha', 'time']);
  });
});
