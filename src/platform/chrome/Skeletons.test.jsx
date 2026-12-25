// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { axeViolations } from '@/ui-kit/test/axe.js';
import { mountKit } from '@/ui-kit/test/mount.testkit.jsx';
import { PageSkeleton, ShellSkeleton, TabBarSkeleton } from './Skeletons.jsx';

describe('Skeletons', () => {
  it('announce Loading once and hide the bars', async () => {
    const host = await mountKit(<PageSkeleton rows={3} />);
    const status = host.querySelector('[role=status]');
    expect(status?.getAttribute('aria-busy')).toBe('true');
    expect(status?.textContent).toBe('Loading');
    expect(host.querySelectorAll('.dq-skeleton-wrap[aria-hidden=true]')).toHaveLength(4);
  });

  it('the shell skeleton has the grid slots of the real frame (no layout shift)', async () => {
    const staff = await mountKit(<ShellSkeleton />);
    expect(
      [...staff.querySelectorAll('[data-dq-slot]')].map((e) => e.getAttribute('data-dq-slot')),
    ).toEqual(['header', 'sidebar', 'main']);
    const customer = await mountKit(<ShellSkeleton variant="customer" />);
    expect(customer.querySelector('[data-dq-slot=sidebar]')).toBeNull();
  });

  it('reserves the height of the tab bar and has no axe violations', async () => {
    const host = await mountKit(<TabBarSkeleton />);
    expect(/** @type {HTMLElement} */ (host.firstElementChild).style.minHeight).toContain('3rem');
    expect(await axeViolations(host)).toEqual([]);
  });
});
