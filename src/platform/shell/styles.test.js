import { describe, expect, it } from 'vitest';
import { installStyles, pickVariant, supportsAdopted, supportsLayers } from './styles.js';

const variants = { shadow: 'S{}', layered: 'L{}', plain: 'P{}' };

describe('pickVariant', () => {
  it('shadow always gets the source variant', () => {
    expect(pickVariant(variants, 'shadow', /** @type {any} */ ({}))).toBe('S{}');
  });
  it('light gets @layer only when CSSLayerBlockRule exists', () => {
    expect(
      pickVariant(variants, 'light', /** @type {any} */ ({ CSSLayerBlockRule: class {} })),
    ).toBe('L{}');
    expect(pickVariant(variants, 'light', /** @type {any} */ ({}))).toBe('P{}');
    expect(supportsLayers(/** @type {any} */ ({}))).toBe(false);
  });
});

describe('installStyles', () => {
  it('shadow + constructable sheets: adopts, and removes on dispose; no <style> element', () => {
    class FakeSheet {
      css = '';
      replaceSync(/** @type {string} */ css) {
        this.css = css;
      }
    }
    const env = /** @type {any} */ ({ CSSStyleSheet: FakeSheet });
    const host = document.createElement('div');
    const root = /** @type {any} */ (host.attachShadow({ mode: 'open' }));
    root.adoptedStyleSheets = [];
    expect(supportsAdopted(root, env)).toBe(true);
    const dispose = installStyles({ target: root, id: 'a', variants, mount: 'shadow', env });
    expect(root.adoptedStyleSheets).toHaveLength(1);
    expect(root.adoptedStyleSheets[0].css).toBe('S{}');
    expect(root.querySelector('style')).toBeNull();
    dispose();
    expect(root.adoptedStyleSheets).toHaveLength(0);
  });

  it('shadow without replaceSync: falls back to a <style> inside the root', () => {
    const host = document.createElement('div');
    const root = host.attachShadow({ mode: 'open' });
    const env = /** @type {any} */ ({ CSSStyleSheet: class {} });
    expect(supportsAdopted(root, env)).toBe(false);
    const dispose = installStyles({ target: root, id: 'a', variants, mount: 'shadow', env });
    const style = root.querySelector('style[data-dq-styles="a"]');
    expect(style?.textContent).toBe('S{}');
    dispose();
    expect(root.querySelector('style')).toBeNull();
  });

  it('light: <style> inside the app root with the layered variant, never in document.head', () => {
    const headBefore = document.head.innerHTML;
    const rootEl = document.createElement('div');
    document.body.append(rootEl);
    const env = /** @type {any} */ ({ CSSLayerBlockRule: class {} });
    const dispose = installStyles({ target: rootEl, id: 'a', variants, mount: 'light', env });
    expect(rootEl.querySelector('style')?.textContent).toBe('L{}');
    expect(document.head.innerHTML).toBe(headBefore);
    dispose();
    expect(rootEl.querySelector('style')).toBeNull();
    rootEl.remove();
  });

  it('sets the CSP nonce on the <style> element, in light mode and in the shadow fallback', () => {
    const rootEl = document.createElement('div');
    const env = /** @type {any} */ ({ CSSLayerBlockRule: class {} });
    const dispose = installStyles({
      target: rootEl,
      id: 'a',
      variants,
      mount: 'light',
      nonce: 'n0nce',
      env,
    });
    expect(rootEl.querySelector('style')?.getAttribute('nonce')).toBe('n0nce');
    dispose();
    const root = document.createElement('div').attachShadow({ mode: 'open' });
    const noSheets = /** @type {any} */ ({ CSSStyleSheet: class {} });
    installStyles({
      target: root,
      id: 'a',
      variants,
      mount: 'shadow',
      nonce: 'n0nce',
      env: noSheets,
    });
    expect(root.querySelector('style')?.getAttribute('nonce')).toBe('n0nce');
  });
});
