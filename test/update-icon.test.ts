import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { UPDATE_ICON } from '../src/update-icon';

describe('update icon', () => {
  it('is an img with an inline WebP, so it shows offline', () => {
    const m = /^<img alt="" src="data:image\/webp;base64,([A-Za-z0-9+/=]+)">$/.exec(UPDATE_ICON);
    expect(m).not.toBeNull();
    const bytes = Buffer.from(m![1], 'base64');
    expect(bytes.subarray(0, 4).toString('latin1')).toBe('RIFF');
    expect(bytes.subarray(8, 12).toString('latin1')).toBe('WEBP');
    expect(bytes.length).toBeLessThan(6000);
  });

  it('fills the tile, which drops its gradient behind a picture', () => {
    const css = readFileSync(resolve(__dirname, '../styles/kit.css'), 'utf8');
    expect(css).toContain('.update-icon svg, .update-icon img { width: 100%; height: 100%; display: block; }');
    expect(css).toContain('.update-icon:has(img) { background: none; overflow: hidden; }');
  });
});
