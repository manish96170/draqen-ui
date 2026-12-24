// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { axeViolations } from '../../test/axe.js';
import { mountKit } from '../../test/mount.testkit.jsx';
import { SecurityLevelChip } from './index.jsx';

describe('SecurityLevelChip', () => {
  it('shows the lock, the name and a translated accessible name', async () => {
    const host = await mountKit(<SecurityLevelChip name="Confidential" color="#d13438" />);
    const chip = /** @type {HTMLElement} */ (host.firstElementChild);
    expect(chip.textContent).toBe('Confidential');
    expect(chip.getAttribute('aria-label')).toBe('Security level: Confidential');
    expect(chip.getAttribute('role')).toBe('group');
    expect(chip.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
    expect(chip.querySelector('.dq-chip__dot')).not.toBeNull();
    expect(chip.getAttribute('data-tone')).toBe('warning');
  });

  it('has no interactive parts and no axe violations', async () => {
    const host = await mountKit(<SecurityLevelChip name="Internal" />);
    expect(host.querySelector('button')).toBeNull();
    expect(await axeViolations(host)).toEqual([]);
  });
});
