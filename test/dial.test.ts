// @vitest-environment happy-dom
// The dial: a dot dragged round a ring. It is a Slider, so the keys, a lock,
// a guess first, a Play button and a lesson's kept positions all work with it.

import { afterEach, describe, expect, it, vi } from 'vitest';
import { dial, lock } from '../src/figure';
import { courseKit } from '../src/kit';

const compass = (v: number) => `${['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(v / 45) % 8]} (${v}°)`;
const key = (input: HTMLInputElement, k: string) => input.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));

describe('dial', () => {
  afterEach(() => vi.restoreAllMocks());

  it('is a range input underneath, labelled, with its value in words for a screen reader', () => {
    const d = dial('Sun from', { value: 204, show: compass, onInput: () => {}, labels: 'compass' });
    expect(d.input.type).toBe('range');
    expect(d.input.getAttribute('aria-label')).toBe('Sun from');
    expect(d.input.getAttribute('aria-valuetext')).toBe('SW (204°)');
    expect([d.input.min, d.input.max, d.input.step]).toEqual(['0', '359', '1']);
    expect(d.node.querySelector('output')!.textContent).toBe('SW (204°)');
    expect([...d.node.querySelectorAll('.fig-dial-mark')].map((m) => m.textContent)).toEqual(['N', 'E', 'S', 'W']);
  });

  it('puts the dot on the ring where the value points: south at the bottom, east on the right', () => {
    const d = dial('Sun from', { value: 180, show: String, onInput: () => {} });
    const dot = d.node.querySelector('.fig-dial-dot')!;
    expect(Number(dot.getAttribute('cx'))).toBeCloseTo(0);
    expect(Number(dot.getAttribute('cy'))).toBeGreaterThan(30);
    d.set(90);
    expect(Number(dot.getAttribute('cx'))).toBeGreaterThan(30);
    expect(Number(dot.getAttribute('cy'))).toBeCloseTo(0);
  });

  it('turns the other way, from another start, for an angle measured from the right', () => {
    const d = dial('Direction', { value: 90, show: String, onInput: () => {}, start: 90, clockwise: false });
    const dot = d.node.querySelector('.fig-dial-dot')!;
    // 90° anticlockwise from the right is the top.
    expect(Number(dot.getAttribute('cx'))).toBeCloseTo(0);
    expect(Number(dot.getAttribute('cy'))).toBeLessThan(-30);
  });

  it('steps round past the top with the arrow keys, in both directions', () => {
    const seen: number[] = [];
    const d = dial('Wind from', { value: 355, step: 5, show: String, onInput: (v) => seen.push(v) });
    key(d.input, 'ArrowRight');
    expect(d.value()).toBe(0);
    key(d.input, 'ArrowLeft');
    expect(d.value()).toBe(355);
    key(d.input, 'ArrowUp');
    key(d.input, 'ArrowUp');
    expect(d.value()).toBe(5);
    expect(seen).toEqual([0, 355, 0, 5]);
  });

  it('wraps a value set from outside the turn, and walks months as well as degrees', () => {
    const d = dial('Closest to the Sun in', { value: 13, min: 0, max: 12, show: String, onInput: () => {}, labels: ['Jan', 'Apr', 'Jul', 'Oct'] });
    expect(d.value()).toBe(1);
    d.set(-1);
    expect(d.value()).toBe(11);
  });

  it('follows a drag round the ring', () => {
    const seen: number[] = [];
    const d = dial('Sun from', { value: 0, show: String, onInput: (v) => seen.push(v) });
    document.body.append(d.node);
    const face = d.node.querySelector('svg')!;
    vi.spyOn(face, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 100, height: 100, right: 100, bottom: 100, x: 0, y: 0, toJSON: () => ({}) } as DOMRect);
    const at = (type: string, x: number, y: number) => face.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, pointerId: 1, bubbles: true, cancelable: true }));
    at('pointerdown', 100, 50); // the right: east
    expect(d.value()).toBe(90);
    at('pointermove', 50, 100); // the bottom: south
    expect(d.value()).toBe(180);
    at('pointermove', 0, 50); // the left: west
    expect(d.value()).toBe(270);
    at('pointerup', 0, 50);
    at('pointermove', 100, 50); // no longer held
    expect(d.value()).toBe(270);
    expect(seen).toEqual([90, 180, 270]);
    d.node.remove();
  });

  it('does not move while a guess first has it locked', () => {
    const d = dial('Sun from', { value: 345, show: String, onInput: () => {} });
    const face = d.node.querySelector('svg')!;
    vi.spyOn(face, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 100, height: 100 } as DOMRect);
    lock([d], true);
    face.dispatchEvent(new PointerEvent('pointerdown', { clientX: 100, clientY: 50, pointerId: 1 }));
    expect(d.value()).toBe(345);
  });

  it('comes in a course kit with the dot in a palette colour', () => {
    const kit = courseKit({ ink: '#111111', young: '#c98a2e' });
    const d = kit.dial('Sun from', { value: 0, show: String, onInput: () => {}, color: 'young' });
    expect((d.node.querySelector('svg') as SVGElement).style.getPropertyValue('--thumb')).toBe('#c98a2e');
  });
});
