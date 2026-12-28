import { expect, it } from 'vitest';
import { holeBox } from './tour-geometry.js';

const r = { left: 100, top: 50, width: 40, height: 20 };
it('pads a rect and rounds a pill', () => {
  expect(holeBox(r, { padding: 4 })).toMatchObject({ left: 96, top: 46, width: 48, height: 28 });
  expect(holeBox(r, { shape: 'pill' }).radius).toBe('9999px');
});
it('a circle is centred on the target', () => {
  const b = holeBox(r, { shape: 'circle', padding: 0 });
  expect(b.width).toBe(b.height);
  expect(b.left + b.width / 2).toBe(120);
  expect(b.top + b.height / 2).toBe(60);
});
