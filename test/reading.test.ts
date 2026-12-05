// @vitest-environment happy-dom
// Text size and look (reading.ts): what is kept, the boot script, the controls.

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { applyReading, READING_BOOT, READING_KEY, READING_SIZES, readingButton, readingControls, readReading, saveReading } from '../src/reading';
import { readingBoot } from '../src/vite';

const html = () => document.documentElement;

beforeEach(() => {
  localStorage.clear();
  html().removeAttribute('data-look');
  html().style.removeProperty('--reading-scale');
  document.body.replaceChildren();
});

describe('reading', () => {
  it('reads Course at the course size when nothing is kept, or the kept value is odd', () => {
    expect(readReading()).toEqual({ look: 'course', size: 1 });
    localStorage.setItem(READING_KEY, 'not json');
    expect(readReading()).toEqual({ look: 'course', size: 1 });
    localStorage.setItem(READING_KEY, JSON.stringify({ look: 'sepia', size: 1.33 }));
    expect(readReading()).toEqual({ look: 'course', size: 1.35 });
  });

  it('puts the look and size on <html>, and none for Course at 100%', () => {
    applyReading({ look: 'night', size: 1.2 });
    expect(html().getAttribute('data-look')).toBe('night');
    expect(html().style.getPropertyValue('--reading-scale')).toBe('1.2');
    applyReading({ look: 'course', size: 1 });
    expect(html().hasAttribute('data-look')).toBe(false);
    expect(html().style.getPropertyValue('--reading-scale')).toBe('');
  });

  it('keeps the choice under one key for the whole site', () => {
    saveReading({ look: 'paper', size: 1.1 });
    expect(JSON.parse(localStorage.getItem(READING_KEY)!)).toEqual({ look: 'paper', size: 1.1 });
    expect(html().getAttribute('data-look')).toBe('paper');
  });

  it('boots the same way before the first paint', () => {
    localStorage.setItem(READING_KEY, JSON.stringify({ look: 'night', size: 1.35 }));
    new Function(READING_BOOT)();
    expect(html().getAttribute('data-look')).toBe('night');
    expect(html().style.getPropertyValue('--reading-scale')).toBe('1.35');
    // Every kept size is one the boot script takes.
    for (const s of READING_SIZES) expect(s >= 0.8 && s <= 1.6).toBe(true);
  });

  it('is put first in the head of every page the build makes', () => {
    const plugin = readingBoot();
    const tags = (plugin.transformIndexHtml as () => { tag: string; children: string; injectTo: string }[])();
    expect(tags).toEqual([{ tag: 'script', children: READING_BOOT, injectTo: 'head-prepend' }]);
  });

  it('steps the text size and picks a look, and every set of controls follows', () => {
    const a = readingControls();
    const b = readingButton();
    document.body.append(a, b);
    const larger = a.querySelector<HTMLButtonElement>('[aria-label="Larger text"]')!;
    larger.click();
    expect(readReading().size).toBe(1.1);
    expect(b.querySelector('.reading-size-now')!.textContent).toBe('110%');
    a.querySelector<HTMLButtonElement>('.look-night')!.click();
    expect(html().getAttribute('data-look')).toBe('night');
    expect(b.querySelector('.look-night')!.getAttribute('aria-pressed')).toBe('true');
    const smaller = a.querySelector<HTMLButtonElement>('[aria-label="Smaller text"]')!;
    smaller.click();
    smaller.click();
    expect(readReading().size).toBe(0.9);
    expect(smaller.disabled).toBe(true);
  });

  it('keeps figures in the course colours in every look', () => {
    const css = readFileSync(resolve(__dirname, '../styles/kit.css'), 'utf8');
    expect(css).toMatch(/\[data-look\] \.fig[^{]*\{[^}]*--ink: var\(--c-ink\)/);
    expect(css).toContain("@import './reading.css';");
  });

  it('never lets a hover tint cover a picked answer\'s green or red', () => {
    // A phone keeps :hover on the button just tapped, so a hover rule that
    // outranks .right or .wrong hides the colour on the answer the reader picked.
    for (const file of ['kit.css', 'plain-type.css', 'review-all.css']) {
      const css = readFileSync(resolve(__dirname, '../styles', file), 'utf8');
      const rules = css.match(/[^{}]*\.btn-ghost[^{}]*:hover[^{}]*\{/g) ?? [];
      for (const rule of rules) expect(rule, `${file}: ${rule.trim()}`).toMatch(/\.right[\s\S]*\.wrong/);
    }
  });
});
