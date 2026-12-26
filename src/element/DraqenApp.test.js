import { afterEach, describe, expect, it, vi } from 'vitest';
import { DraqenApp, TAG_NAME } from './DraqenApp.js';
import { resetPageMode } from './mount-mode.js';

// Booting dynamically imports React, the shell and i18n; on a loaded CI runner the 5 s test and 1 s waitFor defaults flake.
vi.setConfig({ testTimeout: 30_000 });
const waitFor = (/** @type {() => void} */ fn) => vi.waitFor(fn, { timeout: 15_000, interval: 25 });

if (!customElements.get(TAG_NAME)) customElements.define(TAG_NAME, DraqenApp);

/** @param {Record<string, string>} [attrs] @returns {DraqenApp} */
const make = (attrs = {}) => {
  const el = /** @type {DraqenApp} */ (document.createElement(TAG_NAME));
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  el.tokenProvider = async () => 'test-host-token'; // a signed-in host: the auth gate lets the shell through
  return el;
};
const tick = () => new Promise((r) => setTimeout(r, 0));
/** @param {DraqenApp} el */
const treeOf = (el) => el.shadowRoot ?? el;
/** @param {DraqenApp} el */
const booted = (el) =>
  waitFor(() => expect(treeOf(el).querySelector('[data-dq-shell]')).not.toBeNull());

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
    await waitFor(() =>
      expect(el.querySelector('[data-dq-shell]')?.getAttribute('data-dq-mode')).toBe('fullscreen'),
    );
  });

  it('debug lazily loads the React Aria probe dialog', async () => {
    const el = document.body.appendChild(make({ embedded: '', debug: '' }));
    await waitFor(() =>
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
    await waitFor(() => expect(rootOf(el).getAttribute('data-theme')).toBe('high-contrast'));
    el.removeAttribute('theme');
    await waitFor(() => expect(rootOf(el).getAttribute('data-theme')).toBe('light'));
  });

  it('density attribute sets data-density (compact by default, unknown values fall back)', async () => {
    const el = document.body.appendChild(make({ mode: 'standalone' }));
    await booted(el);
    expect(rootOf(el).getAttribute('data-density')).toBe('compact');
    el.setAttribute('density', 'comfortable');
    await waitFor(() => expect(rootOf(el).getAttribute('data-density')).toBe('comfortable'));
    el.setAttribute('density', 'huge');
    await waitFor(() => expect(rootOf(el).getAttribute('data-density')).toBe('compact'));
  });

  it('applies the nonce attribute to every injected <style> in light mode', async () => {
    const el = document.body.appendChild(make({ mode: 'standalone', nonce: 'abc123' }));
    await booted(el);
    const styles = [...el.querySelectorAll('style[data-dq-styles]')];
    // Lazy auth, menus, history and their kit styles may already have arrived.
    const ids = styles.map((x) => x.getAttribute('data-dq-styles'));
    expect(
      ids
        .filter(
          (id) =>
            !['auth-screens', 'menus', 'history'].includes(String(id)) && !id?.startsWith('kit-'),
        )
        .sort(),
    ).toEqual(['auth', 'errors', 'host', 'shell', 'tokens']);
    for (const style of styles) expect(style.getAttribute('nonce')).toBe('abc123');
  });

  it('adds no nonce attribute when none is given', async () => {
    const el = document.body.appendChild(make({ mode: 'standalone' }));
    await booted(el);
    for (const style of el.querySelectorAll('style'))
      expect(style.hasAttribute('nonce')).toBe(false);
  });
});

describe('route attribute, property and draqen:navigate (RULE-2, RULE-9)', () => {
  const outlet = (/** @type {DraqenApp} */ el) => treeOf(el).querySelector('[data-dq-outlet]');
  const status = (/** @type {DraqenApp} */ el) => outlet(el)?.getAttribute('data-dq-status');

  it('the route attribute selects the initial page without an event; the property mirrors it', async () => {
    const seen = vi.fn();
    const el = make({ embedded: '', route: '/_example/42?peek=DQ-1' });
    el.addEventListener('draqen:navigate', seen);
    document.body.appendChild(el);
    await waitFor(() => expect(status(el)).toBe('ok'));
    expect(outlet(el)?.textContent).toContain('Example feature page');
    expect(el.route).toBe('/_example/42?peek=DQ-1');
    expect(seen).not.toHaveBeenCalled();
  });

  it('setting route later navigates silently; an equal value is an echo no-op', async () => {
    const seen = vi.fn();
    const el = make({ embedded: '', route: '/_example' });
    el.addEventListener('draqen:navigate', seen);
    document.body.appendChild(el);
    await waitFor(() => expect(status(el)).toBe('ok'));
    el.route = '/nowhere';
    await waitFor(() => expect(status(el)).toBe('notfound'));
    el.route = '/_example/7';
    await waitFor(() => expect(status(el)).toBe('ok'));
    expect(el.route).toBe('/_example/7');
    el.route = '/_example/7';
    await tick();
    expect(seen).not.toHaveBeenCalled();
  });

  it('setting route to null removes the attribute instead of writing "null"', () => {
    const el = make({ embedded: '', route: '/_example' });
    // @ts-expect-error null clears the attribute
    el.route = null;
    expect(el.hasAttribute('route')).toBe(false);
  });

  it('a route set while the app is still booting is applied', async () => {
    const el = make({ embedded: '', route: '/_example' });
    document.body.appendChild(el);
    el.route = '/_example/11';
    await waitFor(() => expect(status(el)).toBe('ok'));
    await waitFor(() => expect(el.route).toBe('/_example/11'));
    expect(outlet(el)?.textContent).toContain('Example feature page');
  });

  it('a base-path change after boot applies to later events', async () => {
    const seen = vi.fn();
    const el = make({ embedded: '', route: '/_example', 'base-path': '/work' });
    el.addEventListener('draqen:navigate', (e) => seen(/** @type {CustomEvent} */ (e).detail));
    document.body.appendChild(el);
    await waitFor(() => expect(status(el)).toBe('ok'));
    el.setAttribute('base-path', '/other/');
    await el.navigate('/_example/3');
    expect(seen).toHaveBeenCalledWith(expect.objectContaining({ fullPath: '/other/_example/3' }));
  });

  it('navigate() emits exactly one draqen:navigate with base-path in fullPath', async () => {
    const seen = vi.fn();
    const el = make({ embedded: '', route: '/_example', 'base-path': '/work/' });
    el.addEventListener('draqen:navigate', (e) => seen(/** @type {CustomEvent} */ (e).detail));
    document.body.appendChild(el);
    await waitFor(() => expect(status(el)).toBe('ok'));
    expect(await el.navigate('/_example/9')).toBe(true);
    expect(seen).toHaveBeenCalledTimes(1);
    expect(seen).toHaveBeenCalledWith({
      path: '/_example/9',
      fullPath: '/work/_example/9',
      replace: false,
      routeId: 'example.item',
      title: '',
    });
  });

  it('ignores a route that does not start with "/" and navigate() before mount resolves false', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const el = make({ embedded: '', route: '/_example' });
    expect(await el.navigate('/x')).toBe(false);
    document.body.appendChild(el);
    await waitFor(() => expect(status(el)).toBe('ok'));
    el.route = 'issues/1';
    await tick();
    expect(status(el)).toBe('ok');
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it('other attribute changes do not navigate back to a stale route', async () => {
    const el = make({ embedded: '', route: '/_example' });
    document.body.appendChild(el);
    await waitFor(() => expect(status(el)).toBe('ok'));
    await el.navigate('/_example/5');
    el.setAttribute('density', 'comfortable');
    await tick();
    expect(el.route).toBe('/_example/5');
  });
});
