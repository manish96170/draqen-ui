// @vitest-environment jsdom
import { act, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { axeViolations } from '../../test/axe.js';
import { mountShadow } from '../../test/mount-shadow.testkit.jsx';
import { click, focus, mountOverlay, press, settle } from '../../test/overlay.testkit.jsx';
import { CommentThread } from './index.jsx';

const seed = [
  {
    id: 'c1',
    author: { id: 'u1', name: 'Ada' },
    body: 'Internal thing',
    internal: true,
    createdAt: '2026-03-10T09:30:00Z',
  },
  {
    id: 'c2',
    author: { id: 'u2', name: 'Grace' },
    body: 'Public thing',
    createdAt: '2026-03-11T14:05:00Z',
  },
  {
    id: 'c3',
    author: { id: 'u2', name: 'Grace' },
    body: 'Another',
    createdAt: '2026-03-12T14:05:00Z',
  },
];
const box = (/** @type {ParentNode} */ r) =>
  /** @type {HTMLTextAreaElement} */ (r.querySelector('textarea'));
const type = (/** @type {HTMLTextAreaElement} */ el, /** @type {string} */ v) =>
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set?.call(el, v);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
const sendBtn = (/** @type {ParentNode} */ r) =>
  /** @type {HTMLElement} */ (
    [...r.querySelectorAll('button')].find((b) => /^(Comment|Add note)/.test(b.textContent ?? ''))
  );

function Demo(/** @type {Record<string, any>} */ p) {
  const [list, setList] = useState(seed);
  const [n, setN] = useState(0);
  return (
    <>
      <button type="button" onClick={() => setN(n + 1)}>
        rerender {n}
      </button>
      <CommentThread
        comments={list}
        onDelete={(id) => setList((l) => l.filter((c) => c.id !== id))}
        onSubmit={(c) => p.onSubmit?.(c)}
        {...p}
      />
    </>
  );
}

describe('CommentThread', () => {
  it('shows internal comments with a lock chip and text, passes axe', async () => {
    const h = await mountOverlay(<Demo />);
    expect(h.host.querySelectorAll('[data-internal]').length).toBeGreaterThan(0);
    expect(h.host.querySelector('.dq-ct__item[data-internal]')?.textContent).toContain(
      'Internal note',
    );
    expect(await axeViolations(h.host)).toEqual([]);
  });

  it('the visibility switch is a radiogroup with text, icon and a check on the selected option; arrows change it', async () => {
    const { host } = await mountOverlay(<Demo defaultVisibility="external" />);
    const radios = () => [...host.querySelectorAll('.dq-vis__opt')];
    expect(host.querySelector('[role="radiogroup"]')?.getAttribute('aria-label')).toBe(
      'Comment visibility',
    );
    expect(radios().map((r) => r.textContent)).toEqual(['Visible to customer', 'Internal note']);
    expect(radios()[0].querySelectorAll('svg').length).toBe(2);
    expect(radios()[1].querySelectorAll('svg').length).toBe(1);
    expect(host.querySelector('.dq-vis__hint')?.textContent).toBe(
      'This comment is visible to the customer',
    );
    const input = /** @type {HTMLElement} */ (radios()[0].querySelector('input'));
    expect(input.getAttribute('type')).toBe('radio');
    focus(input);
    press('ArrowRight', input);
    expect(host.querySelector('.dq-vis__hint')?.textContent).toBe(
      'Internal note, the customer cannot see this',
    );
    expect(host.querySelector('.dq-ct__composer')?.hasAttribute('data-internal')).toBe(true);
    expect(sendBtn(host).textContent).toContain('Add note');
    expect(host.querySelector('[aria-describedby]')?.getAttribute('aria-describedby')).toBe(
      host.querySelector('.dq-vis__hint')?.id,
    );
  });

  it('sends with Mod+Enter, plain Enter and an IME Enter do not; draft survives re-renders; announces once', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const { host } = await mountOverlay(<Demo defaultVisibility="external" onSubmit={onSubmit} />);
    const t = box(host);
    focus(t);
    type(t, 'Hello there');
    click(/** @type {Element} */ (host.querySelector('button')));
    expect(box(host).value).toBe('Hello there');
    press('Enter', t);
    press('Enter', t, { isComposing: true, metaKey: true });
    press('Enter', t, { keyCode: 229, ctrlKey: true });
    expect(onSubmit).not.toHaveBeenCalled();
    press('Enter', t, { metaKey: true });
    await settle();
    expect(onSubmit).toHaveBeenCalledWith({ body: 'Hello there', internal: false });
    expect(box(host).value).toBe('');
    expect(document.activeElement).toBe(box(host));
    expect(host.querySelector('[role="status"]')?.textContent).toBe('Comment posted');
  });

  it('keeps the draft and shows an error when sending fails; disabled while empty', async () => {
    const onSubmit = vi.fn().mockRejectedValue(new Error('x'));
    const { host } = await mountOverlay(<Demo onSubmit={onSubmit} />);
    expect(
      sendBtn(host).hasAttribute('disabled') ||
        sendBtn(host).getAttribute('aria-disabled') === 'true',
    ).toBe(true);
    type(box(host), 'Draft text');
    click(sendBtn(host));
    await settle();
    expect(box(host).value).toBe('Draft text');
    expect(host.textContent).toContain('Could not send. Your text is kept.');
  });

  it('a customer view has no switch and sends external; internal-only sends internal', async () => {
    const a = vi.fn();
    const { host } = await mountOverlay(<Demo canInternal={false} onSubmit={a} />);
    expect(host.querySelector('[role="radiogroup"]')).toBeNull();
    type(box(host), 'hi');
    click(sendBtn(host));
    await settle();
    expect(a).toHaveBeenCalledWith({ body: 'hi', internal: false });
    const b = vi.fn();
    const h2 = await mountOverlay(<Demo customerFacing={false} onSubmit={b} />);
    type(box(h2.host), 'note');
    click(sendBtn(h2.host));
    await settle();
    expect(b).toHaveBeenCalledWith({ body: 'note', internal: true });
  });

  it('delete keeps focus in the list (next comment, then the composer)', async () => {
    const { host } = await mountOverlay(<Demo onSubmit={() => {}} />);
    const del = (/** @type {string} */ n) =>
      /** @type {HTMLElement} */ (
        host.querySelector(`button[aria-label="Delete comment by ${n}"]`)
      );
    const buttons = () => [...host.querySelectorAll('button[aria-label^="Delete"]')];
    focus(/** @type {HTMLElement} */ (buttons()[0]));
    click(buttons()[0]);
    await settle();
    expect(
      document.activeElement?.closest('[data-comment-id]')?.getAttribute('data-comment-id'),
    ).toBe('c2');
    click(buttons()[0]);
    click(buttons()[0]);
    await settle();
    expect(host.querySelectorAll('[data-comment-id]').length).toBe(0);
    expect(document.activeElement).toBe(box(host));
    expect(del('Ada')).toBeNull();
  });

  it('works inside a shadow root', async () => {
    const shadow = await mountShadow(<Demo onSubmit={() => {}} />);
    expect(shadow.querySelectorAll('input[type="radio"]').length).toBe(2);
    expect(shadow.querySelector('[role="radiogroup"]')).not.toBeNull();
  });

  it('never renders internal comments when canInternal is false', async () => {
    const { host } = await mountOverlay(<Demo canInternal={false} onSubmit={() => {}} />);
    expect(host.textContent).not.toContain('Internal thing');
    expect(host.querySelector('[data-internal]')).toBeNull();
    expect(host.textContent).toContain('Public thing');
  });

  it('staff default to internal until a last-used visibility is given', async () => {
    const onSubmit = vi.fn();
    const a = await mountOverlay(<Demo onSubmit={onSubmit} />);
    expect(a.host.querySelector('.dq-ct__composer')?.hasAttribute('data-internal')).toBe(true);
    const b = await mountOverlay(<Demo defaultVisibility="external" onSubmit={onSubmit} />);
    expect(b.host.querySelector('.dq-ct__composer:not([data-internal])')).not.toBeNull();
  });

  it('a second send while the first is pending is ignored', async () => {
    let done = () => {};
    const onSubmit = vi.fn(
      () =>
        new Promise((r) => {
          done = () => r(undefined);
        }),
    );
    const { host } = await mountOverlay(<Demo defaultVisibility="external" onSubmit={onSubmit} />);
    const t = box(host);
    type(t, 'once');
    press('Enter', t, { metaKey: true });
    press('Enter', t, { metaKey: true });
    click(sendBtn(host));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    await act(async () => done());
  });
});
