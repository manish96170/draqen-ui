// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { axeViolations } from '../../test/axe.js';
import { mountKit } from '../../test/mount.testkit.jsx';
import { EmptyState } from './index.jsx';

const root = (/** @type {HTMLElement} */ h) => /** @type {HTMLElement} */ (h.firstElementChild);

describe('EmptyState', () => {
  it('renders title, description and action, with no live role by default', async () => {
    const host = await mountKit(
      <EmptyState
        title="No issues"
        description="Try a filter."
        action={<button type="button">Clear</button>}
      />,
    );
    expect(host.querySelector('h3')?.textContent).toBe('No issues');
    expect(host.textContent).toContain('Try a filter.');
    expect(root(host).getAttribute('role')).toBeNull();
  });

  it('uses alert for errors and status for locked, and a configurable heading level', async () => {
    const err = await mountKit(<EmptyState tone="error" title="Failed" as="h2" code="req_1" />);
    expect(root(err).getAttribute('role')).toBe('alert');
    expect(err.querySelector('h2')).not.toBeNull();
    expect(err.textContent).toContain('req_1');
    const locked = await mountKit(<EmptyState tone="locked" title="Hidden" />);
    expect(root(locked).getAttribute('role')).toBe('status');
  });

  it('has no axe violations', async () => {
    const host = await mountKit(<EmptyState compact title="Nothing" description="Here." />);
    expect(await axeViolations(host)).toEqual([]);
  });
});
