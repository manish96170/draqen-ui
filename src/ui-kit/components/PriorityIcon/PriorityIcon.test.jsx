// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { axeViolations } from '../../test/axe.js';
import { mountKit } from '../../test/mount.testkit.jsx';
import css from './PriorityIcon.css?dq';
import { PriorityIcon } from './index.jsx';

const svg = (/** @type {HTMLElement} */ h) => /** @type {SVGElement} */ (h.querySelector('svg'));

describe('PriorityIcon', () => {
  it('names each level from the catalogue', async () => {
    const names = [];
    for (const level of [0, 1, 2, 3, 4]) {
      const host = await mountKit(<PriorityIcon level={level} />);
      expect(svg(host).getAttribute('role')).toBe('img');
      names.push(svg(host).getAttribute('aria-label'));
    }
    expect(names).toEqual(['No priority', 'Urgent', 'High', 'Medium', 'Low']);
  });

  it('encodes the level by shape: urgent square, bars filled 3/2/1, none dashes', async () => {
    const filled = async (/** @type {number} */ level) =>
      [...svg(await mountKit(<PriorityIcon level={level} />)).querySelectorAll('rect')].filter(
        (r) => r.getAttribute('fill') === 'currentColor',
      ).length;
    expect(await filled(2)).toBe(3);
    expect(await filled(3)).toBe(2);
    expect(await filled(4)).toBe(1);
    const urgent = svg(await mountKit(<PriorityIcon level={1} />));
    expect(urgent.querySelector('mask')).not.toBeNull();
    const none = svg(await mountKit(<PriorityIcon level={0} />));
    expect(none.querySelectorAll('rect').length).toBe(0);
    expect(none.querySelector('path')).not.toBeNull();
  });

  it('treats an invalid level as none, and supports label and decorative', async () => {
    expect(svg(await mountKit(<PriorityIcon level={9} />)).getAttribute('data-level')).toBe('0');
    expect(
      svg(await mountKit(<PriorityIcon level={2} label="P1" />)).getAttribute('aria-label'),
    ).toBe('P1');
    const d = svg(await mountKit(<PriorityIcon level={2} decorative />));
    expect(d.getAttribute('aria-hidden')).toBe('true');
    expect(d.getAttribute('aria-label')).toBeNull();
  });

  it('reads the priority tokens, keeps shapes in forced colors, has no axe violations', async () => {
    expect(css.shadow).toContain('--dq-priority-urgent');
    expect(css.shadow).toMatch(/forced-colors:\s*active/);
    const host = await mountKit(
      <>
        <PriorityIcon level={1} />
        <PriorityIcon level={3} />
      </>,
    );
    expect(await axeViolations(host)).toEqual([]);
  });
});
