import { describe, expect, it } from 'vitest';
import { axeViolations } from '../../test/axe.js';
import { mountKit } from '../../test/mount.testkit.jsx';
import { ICON_NAMES, Icon } from './index.jsx';

describe('Icon', () => {
  it('is hidden from assistive tech without a title', async () => {
    const host = await mountKit(<Icon name="check" />);
    const svg = /** @type {SVGElement} */ (host.querySelector('svg'));
    expect(svg.getAttribute('aria-hidden')).toBe('true');
    expect(svg.getAttribute('role')).toBeNull();
  });

  it('is an image with a name when given a title', async () => {
    const host = await mountKit(<Icon name="check" title="Done" size={24} />);
    const svg = /** @type {SVGElement} */ (host.querySelector('svg'));
    expect(svg.getAttribute('role')).toBe('img');
    expect(svg.getAttribute('aria-label')).toBe('Done');
    expect(svg.getAttribute('width')).toBe('24');
  });

  it('falls back to the dot for an unknown name and lists the built-in names', async () => {
    const known = await mountKit(<Icon name="dot" />);
    const unknown = await mountKit(<Icon name="nope" />);
    expect(unknown.innerHTML).toBe(known.innerHTML);
    expect(ICON_NAMES).toContain('plus');
  });

  it('has no axe violations', async () => {
    const host = await mountKit(<Icon name="search" title="Search" />);
    expect(await axeViolations(host)).toEqual([]);
  });
});
