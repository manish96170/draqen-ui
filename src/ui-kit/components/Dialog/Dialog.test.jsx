// @vitest-environment jsdom
import { useState } from 'react';
import { Button } from 'react-aria-components';
import { describe, expect, it } from 'vitest';
import { axeViolations } from '../../test/axe.js';
import { click, focus, mountOverlay, press, settle } from '../../test/overlay.testkit.jsx';
import { Popover } from '../Popover/index.jsx';
import { Dialog } from './index.jsx';

function Demo(/** @type {Record<string, any>} */ props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button data-testid="opener" onPress={() => setOpen(true)}>
        Open
      </Button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Rename"
        description="Pick a name."
        footer={<Button onPress={() => setOpen(false)}>Save</Button>}
        {...props}
      >
        <input aria-label="Name" />
        <Button data-testid="second">Second</Button>
      </Dialog>
    </>
  );
}
const q = (/** @type {string} */ s) => document.querySelector(s);
const opener = (/** @type {HTMLElement} */ h) =>
  /** @type {HTMLElement} */ (h.querySelector('[data-testid="opener"]'));

describe('Dialog', () => {
  it('opens in the layer root as a modal named by its title, with the first field focused', async () => {
    const { host, layer } = await mountOverlay(<Demo />);
    focus(opener(host));
    press('Enter', opener(host));
    const dlg = /** @type {HTMLElement} */ (q('[role="dialog"]'));
    expect(layer.contains(dlg)).toBe(true);
    expect(dlg.getAttribute('aria-modal')).toBe('true');
    expect(
      document.getElementById(/** @type {string} */ (dlg.getAttribute('aria-labelledby')))
        ?.textContent,
    ).toBe('Rename');
    expect(dlg.getAttribute('aria-describedby')).not.toBeNull();
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Name');
    expect(host.hasAttribute('inert') || host.getAttribute('aria-hidden') === 'true').toBe(true);
  });

  it('traps Tab inside and returns focus to the opener on Esc', async () => {
    const { host } = await mountOverlay(<Demo />);
    focus(opener(host));
    press('Enter', opener(host));
    const dlg = /** @type {HTMLElement} */ (q('[role="dialog"]'));
    const items = /** @type {HTMLElement[]} */ ([...dlg.querySelectorAll('input, button')]);
    const first = /** @type {HTMLElement} */ (items[0]);
    const last = /** @type {HTMLElement} */ (items.at(-1));
    focus(last);
    press('Tab', last);
    expect(document.activeElement).toBe(first);
    press('Tab', first, { shiftKey: true });
    expect(document.activeElement).toBe(last);
    press('Escape');
    expect(q('[role="dialog"]')).toBeNull();
    await settle();
    expect(document.activeElement).toBe(opener(host));
  });

  it('closes with the translated close button and on an outside press', async () => {
    const { host } = await mountOverlay(<Demo />);
    click(opener(host));
    const close = /** @type {Element} */ (q('button[aria-label="Close"]'));
    expect(close).not.toBeNull();
    click(close);
    expect(q('[role="dialog"]')).toBeNull();
    click(opener(host));
    click(/** @type {Element} */ (q('.dq-dialog-overlay')));
    expect(q('[role="dialog"]')).toBeNull();
  });

  it('is not dismissible when dismissible is false, and can be an alertdialog', async () => {
    const { host } = await mountOverlay(<Demo dismissible={false} alert />);
    click(opener(host));
    expect(q('[role="alertdialog"]')).not.toBeNull();
    expect(q('button[aria-label="Close"]')).toBeNull();
    press('Escape');
    click(/** @type {Element} */ (q('.dq-dialog-overlay')));
    expect(q('[role="alertdialog"]')).not.toBeNull();
  });

  it('Esc closes only the top dialog when two are open', async () => {
    function Stack() {
      const [inner, setInner] = useState(false);
      return (
        <Dialog defaultOpen title="Outer">
          <Button data-testid="inner-open" onPress={() => setInner(true)}>
            More
          </Button>
          <Dialog open={inner} onOpenChange={setInner} title="Inner" />
        </Dialog>
      );
    }
    await mountOverlay(<Stack />);
    click(/** @type {Element} */ (q('[data-testid="inner-open"]')));
    expect(document.querySelectorAll('[role="dialog"]').length).toBe(2);
    press('Escape');
    expect(document.querySelectorAll('[role="dialog"]').length).toBe(1);
    expect(q('[role="dialog"]')?.textContent).toContain('Outer');
  });

  it('supports hideTitle and has no axe violations', async () => {
    const { host } = await mountOverlay(<Demo hideTitle />);
    click(opener(host));
    expect(q('[role="dialog"] h2')?.textContent).toBe('Rename');
    expect(q('button[aria-label="Close"]')).not.toBeNull();
    expect(await axeViolations(document.body)).toEqual([]);
  });

  it('renders a popover opened inside it within its own layer, above it, and Esc closes the popover first', async () => {
    const { layer } = await mountOverlay(
      <Dialog defaultOpen title="Outer">
        <Popover label="Pop" trigger={<Button data-testid="pt">Pick</Button>}>
          <input aria-label="Inner" />
        </Popover>
      </Dialog>,
    );
    click(/** @type {Element} */ (q('[data-testid="pt"]')));
    const pop = /** @type {Element} */ (q('.dq-popover'));
    expect(pop).not.toBeNull();
    const overlay = /** @type {Element} */ (q('.dq-dialog-overlay'));
    expect(overlay.contains(pop)).toBe(true);
    expect(layer.contains(pop)).toBe(true);
    press('Escape');
    expect(q('.dq-popover')).toBeNull();
    expect(q('[role="dialog"]')).not.toBeNull();
  });

  it('locks the app scroller while open and restores it on close', async () => {
    const { host } = await mountOverlay(
      <>
        <div data-dq-slot="main" data-testid="scroller" style={{ overflow: 'auto' }} />
        <Demo />
      </>,
    );
    const scroller = /** @type {HTMLElement} */ (host.querySelector('[data-testid="scroller"]'));
    // The test mounts in the light DOM: the modal's root node is the document, which contains the scroller.
    click(opener(host));
    expect(scroller.style.overflow).toBe('hidden');
    press('Escape');
    expect(scroller.style.overflow).toBe('auto');
  });
});
