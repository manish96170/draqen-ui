// @vitest-environment jsdom
import { act } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { axeViolations } from '../../test/axe.js';
import { mountKit } from '../../test/mount.testkit.jsx';
import { IconButton } from './index.jsx';

describe('IconButton', () => {
  it('uses the label as the accessible name and fires onPress', async () => {
    const onPress = vi.fn();
    const host = await mountKit(<IconButton icon="plus" label="Add" onPress={onPress} />);
    const b = /** @type {HTMLButtonElement} */ (host.querySelector('button'));
    expect(b.getAttribute('aria-label')).toBe('Add');
    act(() => b.click());
    expect(onPress).toHaveBeenCalledOnce();
  });

  it('reflects the pressed state and works without a tooltip', async () => {
    const host = await mountKit(<IconButton icon="star" label="Star" pressed tooltip={false} />);
    expect(host.querySelector('button')?.getAttribute('aria-pressed')).toBe('true');
  });

  it('has no axe violations', async () => {
    const host = await mountKit(<IconButton icon="search" label="Search" shortcut="Mod+K" />);
    expect(await axeViolations(host)).toEqual([]);
  });
});
