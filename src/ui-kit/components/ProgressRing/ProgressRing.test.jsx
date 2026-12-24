// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { axeViolations } from '../../test/axe.js';
import { mountKit } from '../../test/mount.testkit.jsx';
import css from './ProgressRing.css?dq';
import { ProgressRing } from './index.jsx';

const ring = (/** @type {HTMLElement} */ h) => /** @type {HTMLElement} */ (h.firstElementChild);

describe('ProgressRing', () => {
  it('is a named progressbar with value attributes and the number in the centre', async () => {
    const host = await mountKit(<ProgressRing value={42.4} label="Done" />);
    const r = ring(host);
    expect(r.getAttribute('role')).toBe('progressbar');
    expect(r.getAttribute('aria-label')).toBe('Done');
    expect(r.getAttribute('aria-valuemin')).toBe('0');
    expect(r.getAttribute('aria-valuemax')).toBe('100');
    expect(r.getAttribute('aria-valuenow')).toBe('42');
    expect(r.getAttribute('aria-valuetext')).toBe('42%');
    expect(r.textContent).toBe('42%');
    expect(host.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('clamps and draws the arc from the value', async () => {
    const over = await mountKit(<ProgressRing value={250} label="x" />);
    expect(ring(over).getAttribute('aria-valuenow')).toBe('100');
    const under = await mountKit(<ProgressRing value={-5} label="x" />);
    expect(ring(under).getAttribute('aria-valuenow')).toBe('0');
    const half = await mountKit(<ProgressRing value={50} label="x" />);
    expect(half.querySelector('.dq-ring__bar')?.getAttribute('stroke-dasharray')).toBe('50 50');
    expect(
      ring(await mountKit(<ProgressRing value={Number.NaN} label="x" />)).getAttribute(
        'aria-valuenow',
      ),
    ).toBe('0');
  });

  it('takes custom centre content and spoken text', async () => {
    const host = await mountKit(
      <ProgressRing value={30} label="Points" valueText="3 of 10 points">
        3/10
      </ProgressRing>,
    );
    expect(ring(host).textContent).toBe('3/10');
    expect(ring(host).getAttribute('aria-valuetext')).toBe('3 of 10 points');
  });

  it('has no axe violations, calms motion and keeps the arc visible in forced colors', async () => {
    const host = await mountKit(<ProgressRing value={60} label="Done" tone="success" />);
    expect(await axeViolations(host)).toEqual([]);
    expect(css.shadow).toMatch(/prefers-reduced-motion:\s*reduce/);
    expect(css.shadow).toMatch(/forced-colors:\s*active/);
    expect(css.shadow).toContain('--dq-success-solid');
  });
});
