import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { bpOf } from './useBreakpoint.js';

const files = ['src/platform/shell/shell.css', 'src/platform/shell/layouts/customer.css'];
const conds = files.flatMap((f) =>
  [...fs.readFileSync(f, 'utf8').matchAll(/@container dq-app ([^{]*)\{/g)].map((m) => m[1].trim()),
);

describe('container query thresholds match useBreakpoint', () => {
  it('finds the queries', () => expect(conds.length).toBeGreaterThan(3));

  it.each(conds)('%s uses range syntax, so fractional widths match exactly one band', (c) => {
    expect(c).not.toMatch(/(max|min)-width/);
    expect(c).toMatch(/^\(width (<|>=) (640|1024)px\)( and \(width (<|>=) (640|1024)px\))?$/);
  });

  it('JS classifies the fractional boundaries like the CSS ranges', () => {
    expect(bpOf(639.5)).toBe('phone');
    expect(bpOf(640)).toBe('tablet');
    expect(bpOf(1023.5)).toBe('tablet');
    expect(bpOf(1024)).toBe('desktop');
  });
});
