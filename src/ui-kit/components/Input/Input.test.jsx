// @vitest-environment jsdom
import { act } from 'react';
import { describe, expect, it, vi } from 'vitest';
import css from './Input.css?dq';
import { axeViolations } from '../../test/axe.js';
import { mountKit } from '../../test/mount.testkit.jsx';
import { FormField } from '../FormField/index.jsx';
import { Input } from './index.jsx';

const fire = (/** @type {Element} */ el, /** @type {Event} */ ev) =>
  act(() => el.dispatchEvent(ev));
const keydown = (/** @type {Element} */ el, /** @type {KeyboardEventInit} */ init) =>
  fire(el, new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, ...init }));

describe('Input', () => {
  it('marks invalid state and passes native props through', async () => {
    const host = await mountKit(<Input aria-label="Name" invalid placeholder="Ada" readOnly />);
    const el = /** @type {HTMLInputElement} */ (host.querySelector('input'));
    expect(el.getAttribute('aria-invalid')).toBe('true');
    expect(el.hasAttribute('data-invalid')).toBe(true);
    expect(el.placeholder).toBe('Ada');
    expect(el.readOnly).toBe(true);
  });

  it('is not invalid by default', async () => {
    const host = await mountKit(<Input aria-label="Name" />);
    expect(host.querySelector('input')?.hasAttribute('aria-invalid')).toBe(false);
  });

  it('runs onEnter for a real Enter, not for IME confirmation, not for Shift+Enter', async () => {
    const onEnter = vi.fn();
    const host = await mountKit(<Input aria-label="Name" onEnter={onEnter} />);
    const el = /** @type {HTMLElement} */ (host.querySelector('input'));
    keydown(el, {});
    expect(onEnter).toHaveBeenCalledTimes(1);
    fire(el, new CompositionEvent('compositionstart', { bubbles: true }));
    keydown(el, {});
    fire(el, new CompositionEvent('compositionend', { bubbles: true }));
    keydown(el, { shiftKey: true });
    expect(onEnter).toHaveBeenCalledTimes(1);
  });

  it('keeps the caller handlers next to onEnter', async () => {
    const onKeyDown = vi.fn();
    const host = await mountKit(
      <Input aria-label="Name" onEnter={() => {}} onKeyDown={onKeyDown} />,
    );
    keydown(/** @type {Element} */ (host.querySelector('input')), {});
    expect(onKeyDown).toHaveBeenCalledOnce();
  });

  it('has no axe violations (default, title, in a field with an error)', async () => {
    const host = await mountKit(
      <>
        <Input aria-label="Plain" />
        <Input aria-label="Title" variant="title" />
        <FormField label="Email" hint="Work address" error="Not an email">
          <Input type="email" />
        </FormField>
      </>,
    );
    expect(await axeViolations(host)).toEqual([]);
  });
});

describe('Input styles', () => {
  it('has a minimum control height, token text size, no px font and logical padding', () => {
    expect(css.shadow).toMatch(/min-height:\s*var\(--dq-control-h\)/);
    expect(css.shadow).toMatch(/font-size:\s*var\(--dq-text-body\)/);
    expect(css.shadow).not.toMatch(/font-size:\s*[\d.]+px/);
    expect(css.shadow).not.toMatch(
      /\b(left|right|margin-left|margin-right|padding-left|padding-right)\s*:/,
    );
    expect(css.shadow).not.toMatch(/position\s*:/);
  });

  it('draws the boundary with border-strong (3:1) and keeps the title input at the hit size', () => {
    expect(/\.dq-input,[^{]*\{([^}]*)\}/.exec(css.shadow)?.[1]).toMatch(
      /border:[^;]*var\(--dq-border-strong\)/,
    );
    expect(/\.dq-input--title\s*\{([^}]*)\}/.exec(css.shadow)?.[1]).toMatch(
      /min-height:\s*var\(--dq-hit-min\)/,
    );
  });

  it('covers forced colours, invalid and read-only', () => {
    expect(css.shadow).toMatch(/forced-colors:\s*active/);
    expect(css.shadow).toMatch(/\[data-invalid\]/);
    expect(css.shadow).toMatch(/:read-only/);
  });
});
