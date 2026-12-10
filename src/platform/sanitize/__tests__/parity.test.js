// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { hasNativeSanitizer, sanitizeHtml, sanitizeFragment } from '../index.js';

/** @param {(this: Element, html: string, opts?: unknown) => void} impl */
function installNative(impl) {
  Object.defineProperty(Element.prototype, 'setHTML', { value: impl, configurable: true });
}

afterEach(() => {
  delete (/** @type {any} */ (Element.prototype).setHTML);
});

describe('native routing', () => {
  it('uses setHTML with the allow-list when present, and enforce still trims its output', async () => {
    const seen = vi.fn();
    installNative(function (html, opts) {
      seen(opts);
      // A deliberately sloppy native sanitizer: keeps a javascript: link and an onclick.
      this.append(...new DOMParser().parseFromString(html, 'text/html').body.childNodes);
    });
    expect(hasNativeSanitizer()).toBe(true);
    const out = await sanitizeHtml('<a href="javascript:1" onclick="1">x</a><p>ok</p>');
    expect(out).toBe('<a>x</a><p>ok</p>');
    expect(seen.mock.calls[0][0].sanitizer.elements).toContain('p');
    expect(seen.mock.calls[0][0].sanitizer.attributes).toContain('href');
  });

  it('falls back to DOMPurify when the browser rejects the config', async () => {
    installNative(() => {
      throw new TypeError('Invalid Sanitizer configuration.');
    });
    expect(await sanitizeHtml('<p onclick="1">ok</p>')).toBe('<p>ok</p>');
  });

  it('native: false forces the fallback and both paths agree on kept markup', async () => {
    const html = '<h2>T</h2><p>a <b>b</b> <a href="https://e.com/">l</a></p>';
    installNative(function (h) {
      this.append(...new DOMParser().parseFromString(h, 'text/html').body.childNodes);
    });
    const viaNative = await sanitizeHtml(html);
    const viaFallback = await sanitizeHtml(html, { native: false });
    expect(viaNative).toBe(viaFallback);
    const frag = await sanitizeFragment(html, { native: false });
    expect(frag.childNodes.length).toBe(2);
  });
});
