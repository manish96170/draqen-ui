import { describe, expect, it } from 'vitest';
import { axeViolations } from '../../test/axe.js';
import { mountKit } from '../../test/mount.testkit.jsx';
import { ProgressBar } from './index.jsx';

describe('ProgressBar', () => {
  it('reports the value and width when determinate', async () => {
    const host = await mountKit(<ProgressBar value={40} label="Upload" />);
    const bar = /** @type {HTMLElement} */ (host.querySelector('[role="progressbar"]'));
    expect(bar.getAttribute('aria-label')).toBe('Upload');
    expect(bar.getAttribute('aria-valuenow')).toBe('40');
    expect(/** @type {HTMLElement} */ (host.querySelector('.dq-progress__bar')).style.width).toBe(
      '40%',
    );
  });

  it('has no value when indeterminate', async () => {
    const host = await mountKit(<ProgressBar label="Loading" />);
    const bar = /** @type {HTMLElement} */ (host.querySelector('[role="progressbar"]'));
    expect(bar.hasAttribute('aria-valuenow')).toBe(false);
    expect(host.querySelector('[data-indeterminate]')).not.toBeNull();
  });

  it('has no axe violations', async () => {
    const host = await mountKit(<ProgressBar value={10} label="Upload" tone="success" />);
    expect(await axeViolations(host)).toEqual([]);
  });
});
