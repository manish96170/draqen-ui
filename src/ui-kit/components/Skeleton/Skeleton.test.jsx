import { describe, expect, it } from 'vitest';
import { axeViolations } from '../../test/axe.js';
import { mountKit } from '../../test/mount.testkit.jsx';
import { Skeleton } from './index.jsx';

describe('Skeleton', () => {
  it('is hidden from assistive tech and draws one bar per line, the last shorter', async () => {
    const host = await mountKit(<Skeleton lines={3} width={100} height={8} />);
    expect(host.firstElementChild?.getAttribute('aria-hidden')).toBe('true');
    const bars = /** @type {HTMLElement[]} */ ([...host.querySelectorAll('.dq-skeleton')]);
    expect(bars.map((b) => b.style.width)).toEqual(['100px', '100px', '60%']);
  });

  it('can be a circle', async () => {
    const host = await mountKit(<Skeleton circle height={20} width={20} />);
    expect(host.querySelector('[data-circle]')).not.toBeNull();
  });

  it('has no axe violations', async () => {
    const host = await mountKit(<Skeleton />);
    expect(await axeViolations(host)).toEqual([]);
  });
});
