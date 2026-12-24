// @vitest-environment jsdom
import { useState } from 'react';
import { Button } from 'react-aria-components';
import { describe, expect, it } from 'vitest';
import { axeViolations } from '../../test/axe.js';
import { click, focus, mountOverlay, press, settle } from '../../test/overlay.testkit.jsx';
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
    expect(dlg.closest('[aria-modal="true"], [data-rac]')).not.toBeNull();
    expect(
      document.getElementById(/** @type {string} */ (dlg.getAttribute('aria-labelledby')))
        ?.textContent,
    ).toBe('Rename');
    expect(dlg.getAttribute('aria-describedby')).not.toBeNull();
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Name');
    expect(
      opener(host).closest('[aria-hidden="true"], [data-react-aria-top-layer]') ??
        host.getAttribute('aria-hidden'),
    ).not.toBeNull();
  });

  it('traps Tab inside and returns focus to the opener on Esc', async () => {
    const { host } = await mountOverlay(<Demo />);
    focus(opener(host));
    press('Enter', opener(host));
    const dlg = /** @type {HTMLElement} */ (q('[role="dialog"]'));
    const tabbables = () => [...dlg.querySelectorAll('input, button')];
    const last = /** @type {HTMLElement} */ (tabbables().at(-1));
    focus(last);
    press('Tab', last);
    expect(dlg.contains(document.activeElement)).toBe(true);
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
    expect(q('.dq-dialog__head')).toBeNull();
    expect(q('[role="dialog"] h2')?.textContent).toBe('Rename');
    expect(await axeViolations(document.body)).toEqual([]);
  });
});
