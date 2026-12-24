// @vitest-environment jsdom
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { describe, expect, it } from 'vitest';
import { I18nProvider } from '@/platform/i18n/react.js';
import { createKitI18n } from '../../test/kit-i18n.js';
import { axeViolations } from '../../test/axe.js';
import { mountKit } from '../../test/mount.testkit.jsx';
import css from './SlaCountdown.css?dq';
import { SlaCountdown } from './index.jsx';

const state = (/** @type {HTMLElement} */ h) => h.firstElementChild?.getAttribute('data-state');

describe('SlaCountdown', () => {
  it('says time left for ok and at-risk states, with a named glyph', async () => {
    const ok = await mountKit(<SlaCountdown minutes={130} />);
    expect(ok.textContent).toContain('2h 10m left');
    expect(state(ok)).toBe('ok');
    expect(ok.querySelector('svg')?.getAttribute('aria-label')).toBe('On track');
    const warn = await mountKit(<SlaCountdown minutes={30} />);
    expect(state(warn)).toBe('warning');
    expect(warn.querySelector('svg')?.getAttribute('aria-label')).toBe('At risk');
    expect(warn.textContent).toContain('30m left');
  });

  it('breached (minutes < 0) says so in words and uses a different glyph', async () => {
    const host = await mountKit(<SlaCountdown minutes={-15} />);
    expect(state(host)).toBe('breached');
    expect(host.textContent).toContain('Breached 15m ago');
    const ok = await mountKit(<SlaCountdown minutes={500} />);
    expect(host.querySelector('svg')?.innerHTML).not.toBe(ok.querySelector('svg')?.innerHTML);
  });

  it('formats days, paused wins over breached, and null means no SLA', async () => {
    expect((await mountKit(<SlaCountdown minutes={3 * 1440 + 120} />)).textContent).toContain(
      '3d 2h left',
    );
    const paused = await mountKit(<SlaCountdown minutes={-5} paused />);
    expect(state(paused)).toBe('paused');
    expect(paused.textContent).toContain('Paused');
    const none = await mountKit(<SlaCountdown minutes={null} />);
    expect(none.textContent).toBe('No SLA');
    expect(state(await mountKit(<SlaCountdown minutes={Number.NaN} />))).toBe('none');
  });

  it('shows the kind, never announces by itself and has no axe violations', async () => {
    const host = await mountKit(<SlaCountdown minutes={90} kind="First response" warnAt={60} />);
    expect(host.textContent).toContain('First response');
    expect(state(host)).toBe('ok');
    expect(host.querySelector('[aria-live], [role="timer"]')).toBeNull();
    expect(host.querySelector('[role="status"]')?.textContent).toBe('');
    expect(await axeViolations(host)).toEqual([]);
  });

  it('uses state tokens and forced-colors rules', () => {
    expect(css.shadow).toContain('--dq-danger-text');
    expect(css.shadow).toContain('--dq-warning-text');
    expect(css.shadow).toMatch(/forced-colors:\s*active/);
  });

  it('takes an authoritative state, independent of minutes (paused with no due, at risk early)', async () => {
    const paused = await mountKit(<SlaCountdown minutes={null} state="paused" />);
    expect(state(paused)).toBe('paused');
    expect(paused.textContent).toContain('Paused');
    const risk = await mountKit(<SlaCountdown minutes={600} state="at_risk" />);
    expect(state(risk)).toBe('warning');
    expect(risk.textContent).toContain('10h left');
    const run = await mountKit(<SlaCountdown minutes={5} state="running" />);
    expect(state(run)).toBe('ok');
    const met = await mountKit(<SlaCountdown minutes={null} state="met" />);
    expect(state(met)).toBe('met');
    expect(met.textContent).toContain('Met');
    const none = await mountKit(<SlaCountdown minutes={20} state="none" />);
    expect(state(none)).toBe('none');
    const breached = await mountKit(<SlaCountdown minutes={null} state="breached" />);
    expect(breached.textContent).toContain('Breached');
  });

  it('announces a state change once, politely, and not on minute ticks', async () => {
    const i18n = await createKitI18n();
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    /** @param {number} m @param {string} st */
    const draw = (m, st) =>
      act(() =>
        root.render(
          <I18nProvider i18n={i18n}>
            <SlaCountdown minutes={m} state={/** @type {any} */ (st)} />
          </I18nProvider>,
        ),
      );
    const live = () => host.querySelector('[role="status"]');
    draw(100, 'running');
    expect(live()?.textContent).toBe('');
    draw(99, 'running');
    expect(live()?.textContent).toBe('');
    draw(50, 'at_risk');
    expect(live()?.textContent).toBe('SLA status: At risk');
    draw(-1, 'breached');
    expect(live()?.textContent).toBe('SLA status: Breached');
    expect(live()?.getAttribute('aria-live')).toBeNull();
    act(() => root.unmount());
    host.remove();
  });
});
