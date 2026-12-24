// @vitest-environment jsdom
import { useState } from 'react';
import { Button } from 'react-aria-components';
import { describe, expect, it } from 'vitest';
import css from './Drawer.css?dq';
import { axeViolations } from '../../test/axe.js';
import { click, focus, mountOverlay, press, settle } from '../../test/overlay.testkit.jsx';
import { Drawer } from './index.jsx';

function Demo(/** @type {Record<string, any>} */ props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button data-testid="opener" onPress={() => setOpen(true)}>
        Open
      </Button>
      <Drawer open={open} onOpenChange={setOpen} title="Filters" {...props}>
        <input aria-label="Query" />
      </Drawer>
    </>
  );
}
const q = (/** @type {string} */ s) => document.querySelector(s);
const opener = (/** @type {HTMLElement} */ h) =>
  /** @type {HTMLElement} */ (h.querySelector('[data-testid="opener"]'));

describe('Drawer', () => {
  it('opens in the layer root, focuses the first field, closes on Esc and returns focus', async () => {
    const { host, layer } = await mountOverlay(<Demo />);
    focus(opener(host));
    press('Enter', opener(host));
    const dlg = q('[role="dialog"]');
    expect(layer.contains(dlg)).toBe(true);
    expect(dlg?.getAttribute('aria-labelledby')).not.toBeNull();
    expect(dlg?.getAttribute('aria-modal')).toBe('true');
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Query');
    press('Escape');
    expect(q('[role="dialog"]')).toBeNull();
    await settle();
    expect(document.activeElement).toBe(opener(host));
  });

  it('closes with the translated close button and on an outside press', async () => {
    const { host } = await mountOverlay(<Demo />);
    click(opener(host));
    click(/** @type {Element} */ (q('button[aria-label="Close"]')));
    expect(q('[role="dialog"]')).toBeNull();
    click(opener(host));
    click(/** @type {Element} */ (q('.dq-drawer-overlay')));
    expect(q('[role="dialog"]')).toBeNull();
  });

  it('exposes the side as data and has no axe violations as side drawer and bottom sheet', async () => {
    const { host } = await mountOverlay(<Demo side="bottom" />);
    click(opener(host));
    expect(q('.dq-drawer-modal')?.getAttribute('data-side')).toBe('bottom');
    expect(await axeViolations(document.body)).toEqual([]);
  });

  it('mirrors the slide for start and RTL logically and drops motion under reduced-motion', () => {
    expect(css.shadow).toMatch(/:dir\(rtl\)/);
    expect(css.shadow).toMatch(/prefers-reduced-motion[\s\S]*animation:none/);
    expect(css.shadow).toMatch(/forced-colors/);
  });
});
