// @vitest-environment happy-dom
// Colors on the charts' ground, and labels that keep off each other on a map.

import { describe, expect, it } from 'vitest';
import { mapLabels, type MapBox } from '../src/maps';
import { deep } from '../src/sheet';

describe('sheet', () => {
  it('darkens a pale color until words in it read, and leaves a dark one alone', () => {
    expect(deep('#123456')).toBe('#123456');
    const gold = deep('#e0aa3e', '#26211d');
    expect(gold).toMatch(/^#[0-9a-f]{6}$/);
    expect(parseInt(gold.slice(1, 3), 16)).toBeLessThan(0xe0);
    // One it cannot read is handed back as it came.
    expect(deep('tomato')).toBe('tomato');
  });
});

describe('map labels', () => {
  const view = { xy: (lon: number, lat: number): [number, number] => [lon, lat], w: 400, h: 300 };
  it('move to a free side when two would overlap or one would leave the map', () => {
    const taken: MapBox[] = [];
    mapLabels(view, [{ lon: 100, lat: 100, text: 'First place' }, { lon: 110, lat: 104, text: 'Second place' }, { lon: 390, lat: 200, text: 'By the edge' }], undefined, undefined, taken);
    const words = taken.filter((b) => b.w > 10);
    const over = (a: MapBox, b: MapBox) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    expect(words).toHaveLength(3);
    expect(over(words[0], words[1])).toBe(false);
    expect(words[2].x + words[2].w).toBeLessThanOrEqual(400);
  });
});
