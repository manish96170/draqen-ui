// @vitest-environment jsdom
import { act } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { axeViolations } from '../../test/axe.js';
import { mountKit } from '../../test/mount.testkit.jsx';
import { Button } from './index.jsx';

describe('Button', () => {
  it('renders a typed button and fires onPress on click', async () => {
    const onPress = vi.fn();
    const host = await mountKit(<Button onPress={onPress}>Save</Button>);
    const b = /** @type {HTMLButtonElement} */ (host.querySelector('button'));
    expect(b.type).toBe('button');
    act(() => b.click());
    expect(onPress).toHaveBeenCalledOnce();
  });

  it('ignores presses and sets aria-busy while loading', async () => {
    const onPress = vi.fn();
    const host = await mountKit(
      <Button loading onPress={onPress}>
        Save
      </Button>,
    );
    const b = /** @type {HTMLButtonElement} */ (host.querySelector('button'));
    expect(b.getAttribute('aria-busy')).toBe('true');
    expect(b.textContent).toBe('Save');
    act(() => b.click());
    expect(onPress).not.toHaveBeenCalled();
  });

  it('does not press when disabled and exposes toggle and shortcut state', async () => {
    const onPress = vi.fn();
    const host = await mountKit(
      <>
        <Button isDisabled onPress={onPress}>
          Off
        </Button>
        <Button pressed shortcut="Mod+K">
          Toggle
        </Button>
      </>,
    );
    const [off, toggle] = host.querySelectorAll('button');
    act(() => off.click());
    expect(onPress).not.toHaveBeenCalled();
    expect(toggle.getAttribute('aria-pressed')).toBe('true');
    expect(toggle.getAttribute('aria-keyshortcuts')).toMatch(/K/);
  });

  it('has no axe violations', async () => {
    const host = await mountKit(
      <Button icon="plus" variant="primary" shortcut="c">
        New
      </Button>,
    );
    expect(await axeViolations(host)).toEqual([]);
  });
});
