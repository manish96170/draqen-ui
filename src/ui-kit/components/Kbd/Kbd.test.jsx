import { describe, expect, it } from 'vitest';
import { axeViolations } from '../../test/axe.js';
import { mountKit } from '../../test/mount.testkit.jsx';
import { Kbd } from './index.jsx';

describe('Kbd', () => {
  it('renders one key per step and reads the chord once', async () => {
    const host = await mountKit(<Kbd keys="g i" />);
    expect([...host.querySelectorAll('kbd')].map((k) => k.textContent)).toEqual(['G', 'I']);
    expect(host.textContent).toContain('Shortcut: G I');
  });

  it('can be decorative', async () => {
    const host = await mountKit(<Kbd keys="Mod+K" decorative />);
    expect(host.textContent).not.toContain('Shortcut');
    expect(host.querySelector('[aria-hidden="true"]')).not.toBeNull();
  });

  it('shows an invalid chord as written', async () => {
    const host = await mountKit(<Kbd keys="+" decorative />);
    expect(host.querySelector('kbd')?.textContent).toBe('+');
  });

  it('has no axe violations', async () => {
    const host = await mountKit(<Kbd keys="Mod+K" />);
    expect(await axeViolations(host)).toEqual([]);
  });
});
