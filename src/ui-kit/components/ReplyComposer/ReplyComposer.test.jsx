// @vitest-environment jsdom
import { act, createRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { axeViolations } from '../../test/axe.js';
import { mountShadow } from '../../test/mount-shadow.testkit.jsx';
import { click, focus, mountOverlay, press, settle } from '../../test/overlay.testkit.jsx';
import { ReplyComposer, mergeFields } from './index.jsx';

const base = {
  canned: [{ id: 'c1', title: 'Greeting', shortcut: 'hi', body: 'Hi {{customer.name}}, thanks.' }],
  macros: [{ id: 'm1', name: 'Close as duplicate' }],
  sendOptions: [{ id: 'r', label: 'Send and resolve', status: 'resolved' }],
  mergeContext: { 'customer.name': 'Globex' },
  fromLine: 'Acme <a@acme.test>',
  translate: (/** @type {string} */ t) => `[es] ${t}`,
  translateLang: 'Spanish',
};
const box = (/** @type {ParentNode} */ r) =>
  /** @type {HTMLTextAreaElement} */ (r.querySelector('textarea'));
const type = (/** @type {HTMLTextAreaElement} */ el, /** @type {string} */ v) =>
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set?.call(el, v);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
const btn = (/** @type {ParentNode} */ r, /** @type {RegExp} */ re) =>
  /** @type {HTMLElement} */ (
    [...r.querySelectorAll('button')].find((b) => re.test(b.textContent ?? ''))
  );
const item = (/** @type {string} */ name) =>
  /** @type {HTMLElement} */ (
    [...document.querySelectorAll('[role="menuitem"], [role="option"]')].find((n) =>
      n.textContent?.includes(name),
    )
  );

describe('ReplyComposer', () => {
  it('merge fields fill known names and leave unknown ones visible', () => {
    expect(mergeFields('Hi {{ a }} {{b}}', { a: 'X' })).toBe('Hi X {{b}}');
  });

  it('has a named region, From line, no axe violations; internal mode hides From and tints', async () => {
    const { host } = await mountOverlay(<ReplyComposer {...base} onSend={() => {}} />);
    expect(host.querySelector('section')?.getAttribute('aria-label')).toBe('Reply');
    expect(host.textContent).toContain('From: Acme <a@acme.test>');
    expect(await axeViolations(host)).toEqual([]);
    click([...host.querySelectorAll('.dq-vis__opt')][1]);
    expect(host.querySelector('.dq-reply')?.hasAttribute('data-internal')).toBe(true);
    expect(host.textContent).not.toContain('From:');
    expect(btn(host, /Add note/)).toBeTruthy();
  });

  it('sends with Mod+Enter only, ignores IME Enter, keeps the draft over re-renders and clears after sending', async () => {
    const onSend = vi.fn().mockResolvedValue(undefined);
    const { host } = await mountOverlay(<ReplyComposer {...base} onSend={onSend} />);
    const t = box(host);
    focus(t);
    type(t, 'Thanks');
    press('Enter', t);
    press('Enter', t, { metaKey: true, isComposing: true });
    expect(onSend).not.toHaveBeenCalled();
    press('Enter', t, { ctrlKey: true });
    await settle();
    expect(onSend).toHaveBeenCalledWith({ body: 'Thanks', internal: false, status: undefined });
    expect(box(host).value).toBe('');
    expect(host.querySelector('[role="status"]')?.textContent).toBe('Reply sent');
  });

  it('send and set status passes the status; canned inserts with merge fields; macro callback runs', async () => {
    const onSend = vi.fn();
    const onMacro = vi.fn();
    const { host } = await mountOverlay(
      <ReplyComposer {...base} onSend={onSend} onMacro={onMacro} />,
    );
    click(btn(host, /Canned responses/));
    await settle();
    click(item('Greeting'));
    await settle();
    expect(box(host).value).toBe('Hi Globex, thanks.');
    click(btn(host, /Macros/));
    click(item('Close as duplicate'));
    expect(onMacro).toHaveBeenCalledWith({ id: 'm1', name: 'Close as duplicate' });
    click(btn(host, /Send and set status/));
    click(item('Send and resolve'));
    await settle();
    expect(onSend).toHaveBeenCalledWith({
      body: 'Hi Globex, thanks.',
      internal: false,
      status: 'resolved',
    });
  });

  it('translate preview shows the translated, merged text only for external replies', async () => {
    const { host } = await mountOverlay(<ReplyComposer {...base} onSend={() => {}} />);
    type(box(host), 'Hello {{customer.name}}');
    click(
      /** @type {Element} */ (
        host.querySelector('[role="switch"]') ?? host.querySelector('input[type="checkbox"]')
      ),
    );
    expect(host.querySelector('.dq-reply__preview')?.textContent).toContain('[es] Hello Globex');
    click([...host.querySelectorAll('.dq-vis__opt')][1]);
    expect(host.querySelector('.dq-reply__preview')).toBeNull();
  });

  it('keeps the text and shows an error when sending fails; canInternal false has no mode switch; inputRef and open menu props work', async () => {
    const ref = createRef();
    function Host() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            chord
          </button>
          <ReplyComposer
            {...base}
            canInternal={false}
            inputRef={ref}
            sendMenuOpen={open}
            onSendMenuOpenChange={setOpen}
            onSend={() => Promise.reject(new Error('x'))}
          />
        </>
      );
    }
    const { host } = await mountOverlay(<Host />);
    expect(host.querySelector('[role="radiogroup"]')).toBeNull();
    expect(ref.current).toBe(box(host));
    type(box(host), 'keep me');
    click(/** @type {Element} */ (host.querySelector('[data-variant="primary"]')));
    await settle();
    expect(box(host).value).toBe('keep me');
    expect(host.textContent).toContain('Could not send. Your text is kept.');
    click(/** @type {Element} */ (host.querySelector('button')));
    await settle();
    expect(document.querySelector('[role="menu"]')).not.toBeNull();
  });

  it('works inside a shadow root', async () => {
    const shadow = await mountShadow(<ReplyComposer {...base} onSend={() => {}} />);
    expect(shadow.querySelector('textarea')).not.toBeNull();
  });

  it('sends exactly what the preview shows: merged body and the previewed translation', async () => {
    const onSend = vi.fn();
    const { host } = await mountOverlay(<ReplyComposer {...base} onSend={onSend} />);
    type(box(host), 'Hello {{customer.name}}');
    click(/** @type {Element} */ (host.querySelector('input[type="checkbox"]')));
    const shown = host.querySelector('.dq-reply__preview p')?.textContent;
    press('Enter', box(host), { metaKey: true });
    await settle();
    expect(onSend).toHaveBeenCalledWith({
      body: 'Hello Globex',
      internal: false,
      status: undefined,
      translation: { language: 'Spanish', text: shown },
    });
    expect(shown).toBe('[es] Hello Globex');
  });

  it('without the preview only the merged body is sent', async () => {
    const onSend = vi.fn();
    const { host } = await mountOverlay(<ReplyComposer {...base} onSend={onSend} />);
    type(box(host), 'Hi {{customer.name}}');
    press('Enter', box(host), { metaKey: true });
    await settle();
    expect(onSend.mock.calls[0][0].body).toBe('Hi Globex');
    expect(onSend.mock.calls[0][0].translation).toBeUndefined();
  });
});
