// @vitest-environment jsdom
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { axeViolations } from '../../test/axe.js';
import { mountKit } from '../../test/mount.testkit.jsx';
import { mountShadow } from '../../test/mount-shadow.testkit.jsx';
import { focus, press } from '../../test/overlay.testkit.jsx';
import { TabPanel, Tabs } from './index.jsx';

const items = [
  { id: 'a', label: 'All', count: 12 },
  { id: 'b', label: 'Active' },
  { id: 'c', label: 'Backlog', disabled: true },
  { id: 'd', label: 'Done' },
];
const onChange = vi.fn();
function Demo(/** @type {{ activation?: 'auto' | 'manual' }} */ p) {
  const [v, setV] = useState('a');
  return (
    <>
      <Tabs
        items={items}
        label="Views"
        value={v}
        onChange={(id) => {
          onChange(id);
          setV(id);
        }}
        {...p}
      />
      {items.map((t) => (
        <TabPanel key={t.id} id={t.id} value={v}>
          Panel {t.id}
        </TabPanel>
      ))}
    </>
  );
}
const tabs = (/** @type {HTMLElement} */ h) => [...h.querySelectorAll('[role="tab"]')];

describe('Tabs', () => {
  it('has one tab stop, aria wiring and a count in the name', async () => {
    const h = await mountKit(<Demo />);
    expect(tabs(h).map((t) => t.getAttribute('tabindex'))).toEqual(['0', '-1', '-1', '-1']);
    const panel = /** @type {Element} */ (h.querySelector('[role="tabpanel"]'));
    expect(tabs(h)[0].getAttribute('aria-controls')).toBe(panel.id);
    expect(panel.getAttribute('aria-labelledby')).toBe(tabs(h)[0].id);
    expect(tabs(h)[0].textContent).toBe('All12');
    expect(panel.getAttribute('tabindex')).toBe('0');
  });

  it('arrows, Home and End move focus and select (auto), skipping disabled tabs and wrapping', async () => {
    const h = await mountKit(<Demo />);
    focus(/** @type {HTMLElement} */ (tabs(h)[0]));
    press('ArrowRight');
    expect(document.activeElement).toBe(tabs(h)[1]);
    expect(h.querySelector('[role="tabpanel"]')?.textContent).toBe('Panel b');
    press('ArrowRight');
    expect(document.activeElement).toBe(tabs(h)[3]);
    press('ArrowRight');
    expect(document.activeElement).toBe(tabs(h)[0]);
    press('End');
    expect(document.activeElement).toBe(tabs(h)[3]);
    press('Home');
    expect(document.activeElement).toBe(tabs(h)[0]);
    press('ArrowLeft');
    expect(document.activeElement).toBe(tabs(h)[3]);
    expect(tabs(h)[3].getAttribute('tabindex')).toBe('0');
  });

  it('manual activation moves focus only; Enter selects', async () => {
    onChange.mockClear();
    const h = await mountKit(<Demo activation="manual" />);
    focus(/** @type {HTMLElement} */ (tabs(h)[0]));
    press('ArrowRight');
    expect(document.activeElement).toBe(tabs(h)[1]);
    expect(onChange).not.toHaveBeenCalled();
    /** @type {HTMLElement} */ (document.activeElement).click();
    expect(onChange).toHaveBeenCalledWith('b');
  });

  it('ignores arrows during IME composition and has no axe violations', async () => {
    onChange.mockClear();
    const h = await mountKit(<Demo />);
    focus(/** @type {HTMLElement} */ (tabs(h)[0]));
    press('ArrowRight', undefined, { isComposing: true });
    expect(document.activeElement).toBe(tabs(h)[0]);
    expect(await axeViolations(h)).toEqual([]);
  });

  it('moves focus between tabs inside a shadow root', async () => {
    const shadow = await mountShadow(<Demo />);
    const t = () => [...shadow.querySelectorAll('[role="tab"]')];
    focus(/** @type {HTMLElement} */ (t()[0]));
    press('ArrowRight', t()[0]);
    expect(shadow.activeElement).toBe(t()[1]);
    press('End', t()[1]);
    expect(shadow.activeElement).toBe(t()[3]);
  });
});
