// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { sanitizeFragment, sanitizeHtml, setSanitizedHtml, hasNativeSanitizer } from '../index.js';
import { CORPUS, assertInert } from './corpus.testkit.js';

beforeEach(() => {
  /** @type {any} */ (window).__x = undefined;
});

describe('xss corpus (DOMPurify path, jsdom has no Element.setHTML)', () => {
  it('runs the fallback path here', () => {
    expect(hasNativeSanitizer()).toBe(false);
  });

  it.each(CORPUS)('%s yields an inert fragment', async (_name, payload) => {
    const fragment = await sanitizeFragment(payload);
    const box = document.createElement('div');
    box.append(fragment);
    expect(assertInert(box)).toEqual([]);
    expect(box.querySelector('[onerror],[onload]')).toBeNull();
  });

  it.each(CORPUS)('%s yields a stable string', async (_name, payload) => {
    const html = await sanitizeHtml(payload);
    const box = document.createElement('div');
    box.innerHTML = html;
    expect(assertInert(box)).toEqual([]);
    expect(/** @type {any} */ (window).__x).toBeUndefined();
  });

  it('inserts into a shadow root without running anything', async () => {
    const host = document.createElement('div');
    const root = host.attachShadow({ mode: 'open' });
    await setSanitizedHtml(
      root,
      '<p>ok</p><img src=x onerror="window.__x=1"><script>window.__x=1</script>',
    );
    expect(root.innerHTML).toBe('<p>ok</p><img src="x">');
  });
});

describe('allowed output', () => {
  it('keeps benign rich text and adds rel to links', async () => {
    const html = await sanitizeHtml(
      '<h2>T</h2><p>a <b>b</b> <a href="https://example.com/x?y=1#z" target="_blank" rel="opener">l</a></p><ul><li>i</li></ul>',
    );
    expect(html).toBe(
      '<h2>T</h2><p>a <b>b</b> <a href="https://example.com/x?y=1#z" rel="noopener noreferrer">l</a></p><ul><li>i</li></ul>',
    );
  });

  it('keeps relative links, fragments, mailto and tel; drops other schemes', async () => {
    const links = [
      '/a',
      '../b',
      '#c',
      '?d',
      'mailto:a@b.c',
      'tel:+1',
      'ftp://x/y',
      'blob:https://x/y',
      'file:///etc/passwd',
    ];
    const html = await sanitizeHtml(links.map((h) => `<a href="${h}">x</a>`).join(''));
    const hrefs = [...new DOMParser().parseFromString(html, 'text/html').querySelectorAll('a')].map(
      (a) => a.getAttribute('href'),
    );
    expect(hrefs).toEqual(['/a', '../b', '#c', '?d', 'mailto:a@b.c', 'tel:+1', null, null, null]);
  });

  it('allows https images, rejects data: and javascript: images', async () => {
    const html = await sanitizeHtml(
      '<img src="https://example.com/a.png" alt="a"><img src="data:image/png;base64,AAAA"><img src="javascript:1">',
    );
    expect(html).toBe('<img src="https://example.com/a.png" alt="a"><img><img>');
  });

  it('drops style attributes and data- attributes but keeps class and aria-label', async () => {
    const html = await sanitizeHtml(
      '<p class="c" style="color:red" data-x="1" aria-label="L" id="i">t</p>',
    );
    expect(html).toBe('<p class="c" aria-label="L">t</p>');
  });

  it('unwraps unknown elements and keeps their text', async () => {
    expect(await sanitizeHtml('<blink>x<marquee>y</marquee></blink>')).toBe('xy');
  });

  it('the inline profile only allows inline markup', async () => {
    expect(
      await sanitizeHtml('<p>a <b>b</b><img src="https://x/y.png"></p>', { profile: 'inline' }),
    ).toBe('a <b>b</b>');
  });

  it('empty and non-string input is empty', async () => {
    expect(await sanitizeHtml('')).toBe('');
    expect(await sanitizeHtml(/** @type {any} */ (null))).toBe('');
  });

  it('rejects an unknown profile', async () => {
    await expect(sanitizeHtml('x', /** @type {any} */ ({ profile: 'nope' }))).rejects.toThrow(
      /unknown profile/,
    );
  });
});

describe('svg profile (diagrams)', () => {
  const diagram =
    '<svg viewBox="0 0 10 10" width="100" onload="window.__x=1"><defs><marker id="m"><path d="M0 0L1 1"/></marker></defs><g transform="translate(1,1)"><path d="M0 0L5 5" marker-end="url(#m)" stroke="#000" style="x:y"/><text x="1" y="2">Label</text></g><script>window.__x=1</script><foreignObject><p>html</p></foreignObject><use href="#m"/><a href="javascript:1"><text>l</text></a></svg>';

  it('keeps shapes, drops handlers, scripts, foreignObject, use and links', async () => {
    const html = await sanitizeHtml(diagram, { profile: 'svg' });
    const doc = new DOMParser().parseFromString(html, 'text/html');
    expect(doc.querySelector('svg')?.getAttribute('onload')).toBeNull();
    expect(doc.querySelector('svg')?.getAttribute('viewBox')).toBe('0 0 10 10');
    expect(doc.querySelectorAll('script,foreignObject,use,p,[style]').length).toBe(0);
    expect(doc.querySelector('path[marker-end]')?.getAttribute('marker-end')).toBe('url(#m)');
    expect(doc.querySelector('text')?.textContent).toBe('Label');
  });

  it('rejects external url() references in paint attributes', async () => {
    const html = await sanitizeHtml(
      '<svg><rect fill="url(https://evil.example/x#a)" stroke="url(#ok)"/></svg>',
      { profile: 'svg' },
    );
    expect(html).toContain('stroke="url(#ok)"');
    expect(html).not.toContain('evil');
  });

  it('drops html elements nested in the svg namespace', async () => {
    const html = await sanitizeHtml('<svg><div>x</div><p>y</p></svg>', { profile: 'svg' });
    expect(html).not.toContain('<div');
  });
});
