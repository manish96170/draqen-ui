import { afterEach, describe, expect, it, vi } from 'vitest';
import { DraqenApp, TAG_NAME } from './DraqenApp.js';
import { resetPageMode } from './mount-mode.js';

if (!customElements.get(TAG_NAME)) customElements.define(TAG_NAME, DraqenApp);

/** @param {Record<string, string>} [attrs] @returns {DraqenApp} */
const make = (attrs = {}) => {
  const el = /** @type {DraqenApp} */ (document.createElement(TAG_NAME));
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
};
const tick = () => new Promise((r) => setTimeout(r, 0));
/** @param {DraqenApp} el */
const treeOf = (el) => el.shadowRoot ?? el;
/** @param {DraqenApp} el */
const booted = (el) =>
  vi.waitFor(() => expect(treeOf(el).querySelector('[data-dq-shell]')).not.toBeNull());

afterEach(async () => {
  document.body.replaceChildren();
  await tick();
  resetPageMode();
});

describe('mount mode', () => {
  it('embedded attribute -> open shadow root', async () => {
    const el = document.body.appendChild(make({ embedded: '' }));
    expect(el.shadowRoot?.mode).toBe('open');
    expect(el.mountMode).toBe('shadow');
    await booted(el);
    expect(el.querySelector('.dq-root')).toBeNull();
    expect(el.shadowRoot?.querySelector('.dq-root[data-dq-mount="shadow"]')).not.toBeNull();
  });

  it('mode=embedded and mode=fullscreen -> shadow', async () => {
    const a = document.body.appendChild(make({ mode: 'embedded' }));
    expect(a.shadowRoot).not.toBeNull();
    document.body.replaceChildren();
    await tick();
    const b = document.body.appendChild(make({ mode: 'fullscreen' }));
    expect(b.shadowRoot).not.toBeNull();
  });

  it('no attributes and mode=standalone -> light DOM, no shadow root', async () => {
    const el = document.body.appendChild(make({ mode: 'standalone' }));
    expect(el.shadowRoot).toBeNull();
    expect(el.mountMode).toBe('light');
    await booted(el);
    expect(
      el.querySelector('.dq-root[data-dq-mount="light"] [data-dq-slot="main"]'),
    ).not.toBeNull();
  });

  it('absent attachShadow -> light even when embedded', () => {
    const el = make({ embedded: '' });
    Object.defineProperty(el, 'attachShadow', { value: undefined });
    document.body.appendChild(el);
    expect(el.mountMode).toBe('light');
    expect(el.shadowRoot).toBeNull();
  });

  it('mount=light overrides embedded', () => {
    const el = document.body.appendChild(make({ embedded: '', mount: 'light' }));
    expect(el.mountMode).toBe('light');
  });

  it('a second element in another mode warns and follows the page mode', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    document.body.appendChild(make({ embedded: '' }));
    const second = document.body.appendChild(make({ mode: 'standalone' }));
    expect(warn).toHaveBeenCalledOnce();
    expect(second.mountMode).toBe('shadow');
    warn.mockRestore();
  });
});

describe('skeleton, styles and layer root', () => {
  it.each([['embedded'], ['mode']])(
    'renders the slots, a style sheet and a layer root (%s)',
    async (kind) => {
      const el = document.body.appendChild(
        kind === 'embedded' ? make({ embedded: '' }) : make({ mode: 'standalone' }),
      );
      await booted(el);
      const tree = treeOf(el);
      for (const slot of ['header', 'sidebar', 'main', 'footer'])
        expect(tree.querySelector(`[data-dq-slot="${slot}"]`)).not.toBeNull();
      expect(tree.querySelector('style[data-dq-styles="shell"]')).not.toBeNull();
      expect(tree.querySelector('.dq-root > .dq-layer-root[data-dq-layer-root]')).not.toBeNull();
      expect(tree.querySelector('[data-dq-shell]')?.getAttribute('data-dq-mode')).toBe(
        kind === 'embedded' ? 'embedded' : 'standalone',
      );
    },
  );

  it('reflects attribute changes into the shell', async () => {
    const el = document.body.appendChild(make({ mode: 'standalone' }));
    await booted(el);
    el.setAttribute('mode', 'fullscreen');
    await vi.waitFor(() =>
      expect(el.querySelector('[data-dq-shell]')?.getAttribute('data-dq-mode')).toBe('fullscreen'),
    );
  });

  it('debug lazily loads the React Aria probe dialog', async () => {
    const el = document.body.appendChild(make({ embedded: '', debug: '' }));
    await vi.waitFor(() =>
      expect(treeOf(el).querySelector('[data-testid="probe-open"]')).not.toBeNull(),
    );
  });
});

describe('unmount and host pollution', () => {
  it.each([[{ embedded: '' }], [{ mode: 'standalone' }]])(
    'cleans up on disconnect (%o)',
    async (attrs) => {
      const el = document.body.appendChild(make(attrs));
      await booted(el);
      el.remove();
      await tick();
      expect(treeOf(el).querySelector('.dq-root')).toBeNull();
      expect(el.mountMode).toBeNull();
      expect(el.childNodes).toHaveLength(0);
    },
  );

  it('can reconnect after unmount (StrictMode-safe, new root)', async () => {
    const el = document.body.appendChild(make({ embedded: '' }));
    await booted(el);
    el.remove();
    await tick();
    document.body.appendChild(el);
    await booted(el);
    expect(treeOf(el).querySelectorAll('.dq-root')).toHaveLength(1);
  });

  it('a move inside the document does not unmount', async () => {
    const holder = document.body.appendChild(document.createElement('div'));
    const el = holder.appendChild(make({ mode: 'standalone' }));
    await booted(el);
    const root = el.querySelector('.dq-root');
    document.body.appendChild(el);
    await tick();
    expect(el.querySelector('.dq-root')).toBe(root);
  });

  it('removal before the boot chunk resolves leaves nothing behind', async () => {
    const el = document.body.appendChild(make({ embedded: '' }));
    el.remove();
    await tick();
    await tick();
    expect(treeOf(el).querySelector('.dq-root')).toBeNull();
    expect(treeOf(el).querySelector('style')).toBeNull();
  });

  it.each([[{ embedded: '' }], [{ mode: 'standalone' }]])(
    'adds nothing to document.body or document.head outside the element (%o)',
    async (attrs) => {
      const head = document.head.innerHTML;
      const el = document.body.appendChild(make({ ...attrs, debug: '' }));
      await booted(el);
      expect(document.head.innerHTML).toBe(head);
      expect([...document.body.children]).toEqual([el]);
      expect(document.adoptedStyleSheets ?? []).toHaveLength(0);
      el.remove();
      await tick();
      expect(document.head.innerHTML).toBe(head);
      expect(document.body.children).toHaveLength(0);
    },
  );
});

describe('theme, density and CSP nonce', () => {
  const rootOf = (/** @type {DraqenApp} */ el) =>
    /** @type {HTMLElement} */ (treeOf(el).querySelector('.dq-root'));

  it.each([['embedded'], ['mode']])('theme attribute drives data-theme live (%s)', async (kind) => {
    /** @type {Record<string, string>} */
    const attrs =
      kind === 'embedded' ? { embedded: '', theme: 'dark' } : { mode: 'standalone', theme: 'dark' };
    const el = document.body.appendChild(make(attrs));
    await booted(el);
    expect(rootOf(el).getAttribute('data-theme')).toBe('dark');
    el.setAttribute('theme', 'high-contrast');
    await vi.waitFor(() => expect(rootOf(el).getAttribute('data-theme')).toBe('high-contrast'));
    el.removeAttribute('theme');
    await vi.waitFor(() => expect(rootOf(el).getAttribute('data-theme')).toBe('light'));
  });

  it('density attribute sets data-density (compact by default, unknown values fall back)', async () => {
    const el = document.body.appendChild(make({ mode: 'standalone' }));
    await booted(el);
    expect(rootOf(el).getAttribute('data-density')).toBe('compact');
    el.setAttribute('density', 'comfortable');
    await vi.waitFor(() => expect(rootOf(el).getAttribute('data-density')).toBe('comfortable'));
    el.setAttribute('density', 'huge');
    await vi.waitFor(() => expect(rootOf(el).getAttribute('data-density')).toBe('compact'));
  });

  it('applies the nonce attribute to every injected <style> in light mode', async () => {
    const el = document.body.appendChild(make({ mode: 'standalone', nonce: 'abc123' }));
    await booted(el);
    const styles = [...el.querySelectorAll('style[data-dq-styles]')];
    expect(styles.map((x) => x.getAttribute('data-dq-styles')).sort()).toEqual([
      'host',
      'shell',
      'tokens',
    ]);
    for (const style of styles) expect(style.getAttribute('nonce')).toBe('abc123');
  });

  it('adds no nonce attribute when none is given', async () => {
    const el = document.body.appendChild(make({ mode: 'standalone' }));
    await booted(el);
    for (const style of el.querySelectorAll('style'))
      expect(style.hasAttribute('nonce')).toBe(false);
  });
});
