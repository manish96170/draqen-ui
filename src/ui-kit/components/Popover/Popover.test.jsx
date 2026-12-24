// @vitest-environment jsdom
import { Button } from 'react-aria-components';
import { describe, expect, it } from 'vitest';
import css from './Popover.css?dq';
import { axeViolations } from '../../test/axe.js';
import { click, focus, mountOverlay, press, settle } from '../../test/overlay.testkit.jsx';
import { Popover } from './index.jsx';

const view = () => (
  <>
    <Button data-testid="outside">Outside</Button>
    <Popover label="Details" trigger={<Button data-testid="trigger">Open</Button>}>
      {({ close }) => (
        <>
          <input aria-label="Name" />
          <Button onPress={close}>Done</Button>
        </>
      )}
    </Popover>
  </>
);
const q = (/** @type {string} */ s) => document.querySelector(s);

describe('Popover', () => {
  it('opens into the layer root, focuses inside, and Esc closes it and returns focus', async () => {
    const { host, layer } = await mountOverlay(view());
    const trigger = /** @type {HTMLElement} */ (host.querySelector('[data-testid="trigger"]'));
    focus(trigger);
    press('Enter', trigger);
    const dlg = q('[role="dialog"]');
    expect(dlg).not.toBeNull();
    expect(layer.contains(dlg)).toBe(true);
    expect(dlg?.getAttribute('aria-label')).toBe('Details');
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Name');
    press('Escape');
    expect(q('[role="dialog"]')).toBeNull();
    await settle();
    expect(document.activeElement).toBe(trigger);
  });

  it('closes on an outside press and from the render prop', async () => {
    const { host } = await mountOverlay(view());
    const trigger = /** @type {HTMLElement} */ (host.querySelector('[data-testid="trigger"]'));
    click(trigger);
    expect(q('[role="dialog"]')).not.toBeNull();
    click(/** @type {Element} */ (host.querySelector('[data-testid="outside"]')));
    expect(q('[role="dialog"]')).toBeNull();
    click(trigger);
    click(
      /** @type {Element} */ (
        [...document.querySelectorAll('button')].find((b) => b.textContent === 'Done')
      ),
    );
    expect(q('[role="dialog"]')).toBeNull();
  });

  it('has no axe violations open and no motion under reduced-motion', async () => {
    const { host } = await mountOverlay(view());
    click(/** @type {Element} */ (host.querySelector('[data-testid="trigger"]')));
    expect((await axeViolations(document.body)).filter((v) => !v.startsWith('region'))).toEqual([]);
    expect(css.shadow).toMatch(/prefers-reduced-motion[\s\S]*animation:none/);
    expect(css.shadow).toMatch(/forced-colors/);
  });

  it('is non-modal by default (page stays reachable) and modal when asked', async () => {
    const { host } = await mountOverlay(view());
    const trigger = /** @type {HTMLElement} */ (host.querySelector('[data-testid="trigger"]'));
    click(trigger);
    const hidden = () => host.hasAttribute('inert') || host.getAttribute('aria-hidden') === 'true';
    expect(hidden()).toBe(false);
    press('Escape');
    const m = await mountOverlay(
      <Popover modal label="Modal" trigger={<Button data-testid="mt">Open</Button>}>
        <input aria-label="X" />
      </Popover>,
    );
    click(/** @type {Element} */ (m.host.querySelector('[data-testid="mt"]')));
    expect(m.host.hasAttribute('inert') || m.host.getAttribute('aria-hidden') === 'true').toBe(
      true,
    );
  });
});
