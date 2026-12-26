// @vitest-environment jsdom
import { act } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { mountOverlay, press, settle } from '../test/overlay.testkit.jsx';
import { CommentThread } from './CommentThread/index.jsx';
import { ReplyComposer } from './ReplyComposer/index.jsx';

for (const name of ['comment', 'reply']) {
  describe(`${name} Enter submit preference`, () => {
    it('sends on Enter but not Shift+Enter or IME confirmation', async () => {
      const send = vi.fn();
      const node =
        name === 'comment' ? (
          <CommentThread comments={[]} onSubmit={send} submitKey="enter" />
        ) : (
          <ReplyComposer onSend={send} submitKey="enter" />
        );
      const { host } = await mountOverlay(node);
      const field = /** @type {HTMLTextAreaElement} */ (host.querySelector('textarea'));
      act(() => {
        Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set?.call(
          field,
          'hello',
        );
        field.dispatchEvent(new Event('input', { bubbles: true }));
      });
      const shift = new KeyboardEvent('keydown', {
        key: 'Enter',
        shiftKey: true,
        bubbles: true,
        cancelable: true,
      });
      act(() => field.dispatchEvent(shift));
      expect(shift.defaultPrevented).toBe(false);
      press('Enter', field, { isComposing: true });
      press('Enter', field, { keyCode: 229 });
      expect(send).not.toHaveBeenCalled();
      press('Enter', field);
      await settle();
      expect(send).toHaveBeenCalledTimes(1);
    });
  });
}
