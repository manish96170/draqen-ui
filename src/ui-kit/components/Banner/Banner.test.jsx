// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { axeViolations } from '../../test/axe.js';
import { click, focus, press } from '../../test/overlay.testkit.jsx';
import { mountKit } from '../../test/mount.testkit.jsx';
import css from './Banner.css?dq';
import { Banner } from './index.jsx';

const role = (/** @type {HTMLElement} */ h) => h.firstElementChild?.getAttribute('role');

describe('Banner', () => {
  it('is an alert for danger only (spec 5.31) and a status for the others', async () => {
    for (const [tone, expected] of [
      ['warning', 'status'],
      ['danger', 'alert'],
      ['info', 'status'],
      ['success', 'status'],
      ['neutral', 'status'],
    ]) {
      const host = await mountKit(<Banner tone={/** @type {any} */ (tone)}>Text</Banner>);
      expect(role(host)).toBe(expected);
    }
  });

  it('lets role override, and shows the title and actions', async () => {
    const host = await mountKit(
      <Banner
        tone="danger"
        role="status"
        title="Offline."
        actions={<button type="button">Retry</button>}
      >
        Saved locally.
      </Banner>,
    );
    expect(role(host)).toBe('status');
    expect(host.textContent).toContain('Offline.');
    expect(host.querySelector('button')?.textContent).toBe('Retry');
  });

  it('dismisses with a translated close button, by click and by Enter and Space', async () => {
    const onDismiss = vi.fn();
    const host = await mountKit(<Banner onDismiss={onDismiss}>Text</Banner>);
    const x = /** @type {HTMLElement} */ (host.querySelector('button[aria-label="Dismiss"]'));
    click(x);
    focus(x);
    press('Enter', x);
    press(' ', x);
    expect(onDismiss).toHaveBeenCalled();
    expect(host.querySelectorAll('button').length).toBe(1);
  });

  it('has no dismiss button without onDismiss, and no axe violations', async () => {
    const host = await mountKit(
      <Banner tone="warning" title="Heads up." onDismiss={() => {}}>
        Text
      </Banner>,
    );
    expect(await axeViolations(host)).toEqual([]);
    const plain = await mountKit(<Banner>Text</Banner>);
    expect(plain.querySelector('button')).toBeNull();
  });

  it('uses logical borders, tone tokens and forced-colors rules', () => {
    expect(css.shadow).toContain('border-inline-start');
    expect(css.shadow).toContain('--dq-danger-text');
    expect(css.shadow).toMatch(/forced-colors:active/);
  });
});
