// @vitest-environment jsdom
import { act } from 'react';
import { describe, expect, it, vi } from 'vitest';
import css from './Chip.css?dq';
import { axeViolations } from '../../test/axe.js';
import { mountKit } from '../../test/mount.testkit.jsx';
import { Chip } from './index.jsx';

const key = (/** @type {Element} */ el, /** @type {string} */ k) =>
  act(() => {
    el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
  });

describe('Chip', () => {
  it('renders plain text', async () => {
    const host = await mountKit(<Chip label="Bug" tone="danger" />);
    expect(host.textContent).toBe('Bug');
    expect(host.querySelector('button')).toBeNull();
  });

  it('is a button when clickable', async () => {
    const onClick = vi.fn();
    const host = await mountKit(<Chip label="Open" onClick={onClick} />);
    act(() => /** @type {HTMLElement} */ (host.querySelector('button')).click());
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('removes through the button and through Backspace or Delete', async () => {
    const onRemove = vi.fn();
    const host = await mountKit(<Chip label="Bug" onRemove={onRemove} />);
    const x = /** @type {HTMLElement} */ (host.querySelector('.dq-chip__x'));
    expect(x.getAttribute('aria-label')).toBe('Remove Bug');
    act(() => x.click());
    key(x, 'Backspace');
    key(x, 'Delete');
    key(x, 'a');
    expect(onRemove).toHaveBeenCalledTimes(3);
  });

  it('has no axe violations', async () => {
    const host = await mountKit(
      <Chip label="Bug" color="red" icon="tag" onClick={() => {}} onRemove={() => {}} />,
    );
    expect(await axeViolations(host)).toEqual([]);
  });
});

describe('Chip target size', () => {
  it('sizes both buttons from --dq-hit-min (24, 44 on coarse pointers)', async () => {
    const block = /\.dq-chip__main,\s*\.dq-chip__x\s*\{([^}]*)\}/.exec(css.shadow)?.[1] ?? '';
    expect(block).toMatch(/min-width:\s*var\(--dq-hit-min\)/);
    expect(block).toMatch(/min-height:\s*var\(--dq-hit-min\)/);
  });
});
