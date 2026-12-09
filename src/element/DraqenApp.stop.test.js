import { afterEach, describe, expect, it, vi } from 'vitest';
import { DraqenApp, TAG_NAME } from './DraqenApp.js';
import { claimPageMode, resetPageMode } from './mount-mode.js';

const unmount = vi.fn(() => {
  throw new Error('unmount exploded');
});
vi.mock('../app/boot.jsx', () => ({ boot: () => ({ update() {}, unmount }) }));

if (!customElements.get(TAG_NAME)) customElements.define(TAG_NAME, DraqenApp);
const tick = () => new Promise((r) => setTimeout(r, 0));

afterEach(() => {
  document.body.replaceChildren();
  resetPageMode();
  unmount.mockClear();
});

describe('#stop is exception-safe', () => {
  it.each([[{ embedded: '' }], [{ mode: 'standalone' }]])(
    'still removes the root, releases the page mode and reports the error (%o)',
    async (attrs) => {
      const el = /** @type {DraqenApp} */ (document.createElement(TAG_NAME));
      for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
      const errors = /** @type {CustomEvent[]} */ ([]);
      el.addEventListener('draqen:error', (e) => errors.push(/** @type {CustomEvent} */ (e)));
      document.body.append(el);
      await vi.waitFor(() =>
        expect((el.shadowRoot ?? el).querySelector('.dq-root')).not.toBeNull(),
      );
      await tick();
      el.remove();
      await tick();
      expect(unmount).toHaveBeenCalledOnce();
      expect((el.shadowRoot ?? el).querySelector('.dq-root')).toBeNull();
      expect(el.mountMode).toBeNull();
      expect(errors.map((e) => e.detail)).toEqual([
        { code: 'unmount_failed', message: 'unmount exploded', fatal: false },
      ]);
      // the page-mode claim was released: the opposite mode can now be claimed
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const other = 'embedded' in attrs ? 'light' : 'shadow';
      expect(claimPageMode(other)).toBe(other);
      warn.mockRestore();
    },
  );
});
