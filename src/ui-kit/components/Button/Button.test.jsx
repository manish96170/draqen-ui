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

describe('Button href and loading', () => {
  it('renders a link when href is given and keeps the variant hooks', async () => {
    const host = await mountKit(
      <Button href="/x" variant="link">
        Docs
      </Button>,
    );
    const a = /** @type {HTMLAnchorElement} */ (host.querySelector('a'));
    expect(a.getAttribute('href')).toBe('/x');
    expect(a.dataset.variant).toBe('link');
    expect(host.querySelector('button')).toBeNull();
    expect(await axeViolations(host)).toEqual([]);
  });

  it('is not a link when disabled or loading', async () => {
    const host = await mountKit(
      <Button href="/x" loading>
        Docs
      </Button>,
    );
    const a = /** @type {HTMLElement} */ (host.querySelector('[data-rac]'));
    expect(a.getAttribute('aria-disabled')).toBe('true');
  });

  it('keeps label and icon rendered while loading so the width does not change', async () => {
    const host = await mountKit(
      <Button loading icon="plus" shortcut="c">
        Save
      </Button>,
    );
    expect(host.querySelector('.dq-button__label')?.textContent).toBe('Save');
    expect(host.querySelector('.dq-icon')).not.toBeNull();
    expect(host.querySelector('.dq-button__spin')).not.toBeNull();
  });
});
