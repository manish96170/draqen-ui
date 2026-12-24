// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { axeViolations } from '../../test/axe.js';
import { mountKit } from '../../test/mount.testkit.jsx';
import css from './PropertyRow.css?dq';
import { PropertyRow } from './index.jsx';

describe('PropertyRow', () => {
  it('is a group named by its label', async () => {
    const host = await mountKit(<PropertyRow label="Assignee">Ada</PropertyRow>);
    const g = /** @type {HTMLElement} */ (host.firstElementChild);
    expect(g.getAttribute('role')).toBe('group');
    expect(host.querySelector('.dq-prop__label')?.id === g.getAttribute('aria-labelledby')).toBe(
      true,
    );
    expect(host.querySelector('.dq-prop__label')?.textContent).toBe('Assignee');
    expect(host.querySelector('.dq-prop__value')?.textContent).toBe('Ada');
  });

  it('with htmlFor the label names the control (clicking it focuses the control)', async () => {
    const host = await mountKit(
      <PropertyRow label="Title" htmlFor="t1">
        <input id="t1" />
      </PropertyRow>,
    );
    const label = /** @type {HTMLLabelElement} */ (host.querySelector('label'));
    expect(label.htmlFor).toBe('t1');
    expect(host.firstElementChild?.getAttribute('role')).toBeNull();
    expect(await axeViolations(host)).toEqual([]);
  });

  it('marks read-only values, has no axe violations, keeps the hit-size floor', async () => {
    const host = await mountKit(
      <PropertyRow label="Created" readOnly>
        Today
      </PropertyRow>,
    );
    expect(host.querySelector('.dq-prop__value')?.hasAttribute('data-readonly')).toBe(true);
    expect(await axeViolations(host)).toEqual([]);
    expect(css.shadow).toContain('min-height:var(--dq-control-h)');
  });
});
