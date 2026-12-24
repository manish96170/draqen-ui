// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { axeViolations } from '../../test/axe.js';
import { mountKit } from '../../test/mount.testkit.jsx';
import css from './StatTile.css?dq';
import { StatTile } from './index.jsx';

describe('StatTile', () => {
  it('shows the label, value and hint', async () => {
    const host = await mountKit(
      <StatTile label="Open issues" value="128" hint="12 more than last week" tone="danger" />,
    );
    const g = /** @type {HTMLElement} */ (host.firstElementChild);
    expect(host.querySelector('.dq-stat__label')?.textContent).toBe('Open issues');
    expect(host.querySelector('.dq-stat__value')?.textContent).toBe('128');
    expect(host.querySelector('.dq-stat__hint')?.textContent).toBe('12 more than last week');
    expect(g.getAttribute('data-tone')).toBe('danger');
  });

  it('omits the hint and passes axe', async () => {
    const host = await mountKit(
      <>
        <StatTile label="A" value={1} />
        <StatTile label="B" value={2} />
      </>,
    );
    expect(host.querySelector('.dq-stat__hint')).toBeNull();
    expect(await axeViolations(host)).toEqual([]);
  });

  it('scales with text size and uses the text tokens', () => {
    expect(css.shadow).toContain('--dq-text-2xl');
    expect(css.shadow).toContain('--dq-danger-text');
    expect(css.shadow).toMatch(/forced-colors:\s*active/);
  });
});
