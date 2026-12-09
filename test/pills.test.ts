// @vitest-environment happy-dom
// Pills: a choice among a few named things. A radio group to the reader and a
// Slider to the figure, so a lock, a guess first and a lesson's kept positions
// work with it as with the slider it replaces.

import { describe, expect, it } from 'vitest';
import { lock, pills } from '../src/figure';
import { courseKit } from '../src/kit';

const RIDERS = ['Seafloor and chert', 'Seamount', 'Island arc'];
const key = (b: Element, k: string) => b.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
const radios = (p: { node: HTMLElement }) => [...p.node.querySelectorAll<HTMLButtonElement>('[role=radio]')];

describe('pills', () => {
  it('is a labelled radio group with the picked pill checked and the only one in the tab order', () => {
    const p = pills('On the plate', { options: RIDERS, value: 1, onInput: () => {} });
    expect(p.node.querySelector('[role=radiogroup]')!.getAttribute('aria-label')).toBe('On the plate');
    expect(radios(p).map((b) => b.textContent)).toEqual(RIDERS);
    expect(radios(p).map((b) => b.getAttribute('aria-checked'))).toEqual(['false', 'true', 'false']);
    expect(radios(p).map((b) => b.tabIndex)).toEqual([-1, 0, -1]);
    expect(p.value()).toBe(1);
  });

  it('keeps a hidden range input with the index, so kept positions and a replaced slider line up', () => {
    const p = pills('On the plate', { options: RIDERS, value: 0, onInput: () => {} });
    expect(p.input.type).toBe('range');
    expect([p.input.min, p.input.max, p.input.step, p.input.value]).toEqual(['0', '2', '1', '0']);
    expect(p.input.getAttribute('aria-hidden')).toBe('true');
    expect(p.input.tabIndex).toBe(-1);
    // A lesson puts a kept position back by setting the input and firing input.
    const seen: number[] = [];
    const q = pills('On the plate', { options: RIDERS, value: 0, onInput: (i) => seen.push(i) });
    q.input.value = '2';
    q.input.dispatchEvent(new Event('input', { bubbles: true }));
    expect(seen).toEqual([2]);
    expect(radios(q)[2].classList.contains('on')).toBe(true);
  });

  it('picks with a tap, and reports the move as an input event a lesson can keep', () => {
    const seen: number[] = [];
    const p = pills('On the plate', { options: RIDERS, value: 0, onInput: (i) => seen.push(i) });
    let inputs = 0;
    p.node.addEventListener('input', () => inputs++);
    radios(p)[2].click();
    radios(p)[2].click();
    expect(seen).toEqual([2]);
    expect(inputs).toBe(1);
    expect(p.input.value).toBe('2');
  });

  it('moves the pick with the arrow keys, round the ends, and Home and End', () => {
    const seen: number[] = [];
    const p = pills('Mode', { options: ['Once a note', 'Loop', 'Run free'], value: 0, onInput: (i) => seen.push(i) });
    document.body.append(p.node);
    key(radios(p)[0], 'ArrowRight');
    key(radios(p)[1], 'ArrowDown');
    key(radios(p)[2], 'ArrowRight');
    key(radios(p)[0], 'ArrowLeft');
    key(radios(p)[2], 'Home');
    key(radios(p)[0], 'End');
    expect(seen).toEqual([1, 2, 0, 2, 0, 2]);
    expect(document.activeElement).toBe(radios(p)[2]);
    p.node.remove();
  });

  it('does not move while a guess first has it locked, and the pills show it', async () => {
    const p = pills('On the plate', { options: RIDERS, value: 0, onInput: () => {} });
    lock([p], true);
    radios(p)[1].click();
    expect(p.value()).toBe(0);
    await Promise.resolve();
    expect(radios(p).every((b) => b.disabled)).toBe(true);
    lock([p], false);
    await Promise.resolve();
    radios(p)[1].click();
    expect(p.value()).toBe(1);
  });

  it('sets from outside, clamped to the options', () => {
    const seen: number[] = [];
    const p = pills('Bulkhead', { options: ['None', 'Built'], value: 0, onInput: (i) => seen.push(i) });
    p.set(5);
    expect(p.value()).toBe(1);
    expect(seen).toEqual([1]);
    expect(() => pills('One', { options: ['only'], value: 0, onInput: () => {} })).toThrow();
  });

  it('comes in a course kit with the dot in a palette colour', () => {
    const kit = courseKit({ ink: '#111111', rose: '#b0456e' });
    const p = kit.pills('On the plate', { options: RIDERS, value: 0, onInput: () => {}, color: 'rose' });
    expect((p.node.querySelector('[role=radiogroup]') as HTMLElement).style.getPropertyValue('--thumb')).toBe('#b0456e');
  });
});
