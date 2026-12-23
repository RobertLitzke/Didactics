// @vitest-environment happy-dom
// A tap anywhere on a drawing places the reader's mark there: on its handle too.

import { describe, expect, it } from 'vitest';
import { svg } from '../src/dom';
import { placeable } from '../src/figure';

function setup() {
  const handle = svg('circle', { cx: 200, cy: 100, r: 12 });
  const s = svg('svg', { viewBox: '0 0 400 200' }, handle) as SVGSVGElement;
  Object.defineProperty(s, 'viewBox', { value: { baseVal: { width: 400, height: 200 } } });
  s.getBoundingClientRect = () => ({ left: 0, top: 0, width: 400, height: 200 }) as DOMRect;
  s.setPointerCapture = () => {};
  const placed: number[][] = [];
  placeable(s, handle, (x, y) => placed.push([x, y]), () => {}).enable(true);
  const send = (on: Element, type: string, x: number, y: number) => on.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, bubbles: true, pointerId: 1 }));
  return { s, handle, placed, send };
}

describe('placeable', () => {
  it('takes a tap on the drag handle, like a tap anywhere else', () => {
    const { s, handle, placed, send } = setup();
    send(handle, 'pointerdown', 206, 104);
    send(s, 'pointerup', 206, 104);
    expect(placed).toEqual([[206, 104]]);
    send(s, 'pointerdown', 50, 60);
    send(s, 'pointerup', 50, 60);
    expect(placed[1]).toEqual([50, 60]);
  });

  it('follows a drag from the handle, and the release adds nothing', () => {
    const { s, handle, placed, send } = setup();
    send(handle, 'pointerdown', 200, 100);
    send(s, 'pointermove', 240, 90);
    send(s, 'pointerup', 240, 90);
    send(s, 'pointermove', 300, 90);
    expect(placed).toEqual([[240, 90]]);
  });
});
