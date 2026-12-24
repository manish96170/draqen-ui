// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { axeViolations } from '../../test/axe.js';
import { mountKit } from '../../test/mount.testkit.jsx';
import css from './StatusIcon.css?dq';
import { STATUS_CATEGORIES, StatusIcon } from './index.jsx';

const svg = (/** @type {HTMLElement} */ h) => /** @type {SVGElement} */ (h.querySelector('svg'));

describe('StatusIcon', () => {
  it('names every category from the catalogue and draws a distinct shape for each', async () => {
    const shapes = new Set();
    for (const c of STATUS_CATEGORIES) {
      const host = await mountKit(<StatusIcon category={c} />);
      expect(svg(host).getAttribute('role')).toBe('img');
      expect(svg(host).getAttribute('aria-label')).toMatch(/^[A-Z]/);
      shapes.add(svg(host).innerHTML.replace(/id="[^"]*"|url\(#[^)]*\)/g, ''));
    }
    expect(shapes.size).toBe(STATUS_CATEGORIES.length);
  });

  it('uses the given label, and falls back to unstarted for an unknown category', async () => {
    const named = await mountKit(<StatusIcon category="started" label="In review" />);
    expect(svg(named).getAttribute('aria-label')).toBe('In review');
    const odd = await mountKit(<StatusIcon category="nope" />);
    expect(svg(odd).getAttribute('data-category')).toBe('unstarted');
  });

  it('fills the started pie by progress, clamped to 0..1', async () => {
    const pie = async (/** @type {number} */ p) =>
      svg(await mountKit(<StatusIcon category="started" progress={p} />));
    expect((await pie(0)).querySelector('path')?.getAttribute('d')).toBe('M7 7V4');
    expect((await pie(0.25)).querySelector('path')?.getAttribute('d')).toContain('0 1');
    expect((await pie(0.75)).querySelector('path')?.getAttribute('d')).toContain('1 1');
    expect((await pie(2)).querySelectorAll('circle').length).toBe(2);
    expect((await pie(Number.NaN)).querySelectorAll('circle').length).toBe(1);
  });

  it('can be decorative, uses currentColor and survives forced colors', async () => {
    const host = await mountKit(<StatusIcon category="completed" decorative color="#123456" />);
    expect(svg(host).getAttribute('aria-hidden')).toBe('true');
    expect(svg(host).getAttribute('role')).toBeNull();
    expect(svg(host).style.color).toBe('');
    expect(svg(host).style.getPropertyValue('--dq-status-custom')).toBe('#123456');
    expect(css.shadow).toMatch(/forced-colors:\s*active\)\{[^@]*\.dq-status\[data-custom\]/);
    expect(host.innerHTML).toContain('currentColor');
    expect(css.shadow).toMatch(/forced-colors:\s*active/);
    expect(css.shadow).toContain('--dq-status-triage');
  });

  it('has unique mask ids and no axe violations', async () => {
    const host = await mountKit(
      <>
        <StatusIcon category="completed" />
        <StatusIcon category="canceled" />
      </>,
    );
    const ids = [...host.querySelectorAll('mask')].map((m) => m.id);
    expect(new Set(ids).size).toBe(2);
    expect(await axeViolations(host)).toEqual([]);
  });

  it('keeps started at 0 progress different from unstarted', async () => {
    const a = svg(await mountKit(<StatusIcon category="started" progress={0} />));
    const b = svg(await mountKit(<StatusIcon category="unstarted" />));
    expect(a.innerHTML).not.toBe(b.innerHTML);
  });
});
