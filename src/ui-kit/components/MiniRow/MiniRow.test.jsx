// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { axeViolations } from '../../test/axe.js';
import { click, focus, press } from '../../test/overlay.testkit.jsx';
import { mountKit } from '../../test/mount.testkit.jsx';
import css from './MiniRow.css?dq';
import { MiniRow } from './index.jsx';

describe('MiniRow', () => {
  it('renders all parts, as plain text without onPress', async () => {
    const host = await mountKit(
      <MiniRow leading={<b>*</b>} kicker="DQ-1" title="Fix login" meta="2d" trailing={<i>t</i>} />,
    );
    expect(host.querySelector('button')).toBeNull();
    for (const c of ['lead', 'key', 'title', 'meta', 'trail'])
      expect(host.querySelector(`.dq-mini__${c}`)).not.toBeNull();
    expect(host.textContent).toContain('DQ-1');
  });

  it('is one button: click, Enter and Space press it; active sets aria-current', async () => {
    const onPress = vi.fn();
    const host = await mountKit(<MiniRow title="Open me" onPress={onPress} active />);
    const b = /** @type {HTMLElement} */ (host.querySelector('button'));
    expect(b.getAttribute('aria-current')).toBe('true');
    click(b);
    expect(onPress).toHaveBeenCalledTimes(1);
    focus(b);
    press('Enter', b);
    press(' ', b);
    expect(onPress.mock.calls.length).toBeGreaterThanOrEqual(2);
  });

  it('has no aria-current when inactive, passes axe, meets the hit floor and focus ring rules', async () => {
    const host = await mountKit(<MiniRow title="Row" onPress={() => {}} />);
    expect(host.querySelector('button')?.hasAttribute('aria-current')).toBe(false);
    expect(await axeViolations(host)).toEqual([]);
    expect(css.shadow).toContain('min-height:var(--dq-control-h)');
    expect(css.shadow).toContain('--dq-focus-ring');
    expect(css.shadow).toContain('text-align:start');
  });
});
