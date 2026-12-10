import { expect, test } from '@playwright/test';

const BENIGN = [
  '<p>Hello <b>world</b> <a href="https://example.com/" target="_blank">link</a></p>',
  '<h1>T</h1><ul><li>one</li><li>two <code>x</code></li></ul><ol start="3"><li>c</li></ol>',
  '<table><thead><tr><th scope="col">A</th></tr></thead><tbody><tr><td colspan="2">1</td></tr></tbody></table>',
  '<blockquote><p>q</p></blockquote><pre><code class="lang-js">let a = 1 &lt; 2;</code></pre>',
  '<img src="https://example.com/a.png" alt="a" width="10"><a href="/rel#x">r</a><a href="mailto:a@b.c">m</a>',
  '<p>a<br>b <em>i</em> <del>d</del> <mark>m</mark> <sub>1</sub><sup>2</sup> &amp; &lt;tag&gt;</p>',
  '<a href="javascript:window.__x=1">bad</a><img src="data:image/png;base64,AAAA" alt="d"><p style="x:y" data-a="1">s</p>',
];

for (const mount of ['shadow', 'light']) {
  test.describe(`sanitize, ${mount} mount`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/e2e/fixtures/sanitize-host.html?mount=${mount}`);
      await page.waitForSelector('html[data-ready="true"]');
    });

    test('whole corpus is inert on the default path, nothing executes', async ({ page }) => {
      const result = await page.evaluate(async () => {
        const s = /** @type {any} */ (window).__sanitize;
        const out = [];
        for (const [name, payload] of s.corpus) {
          const r = await s.insert(payload);
          if (r.problems.length || r.fired) out.push({ name, ...r });
        }
        return { native: s.native, bad: out, count: s.corpus.length };
      });
      expect(result.count).toBeGreaterThan(40);
      expect(result.bad).toEqual([]);
    });

    test('whole corpus is inert on the DOMPurify fallback path', async ({ page }) => {
      const bad = await page.evaluate(async () => {
        const s = /** @type {any} */ (window).__sanitize;
        const out = [];
        for (const [name, payload] of s.corpus) {
          const r = await s.insert(payload, { native: false });
          if (r.problems.length || r.fired) out.push({ name, ...r });
        }
        return out;
      });
      expect(bad).toEqual([]);
    });

    test('native and fallback paths give identical output for markup the allow-list keeps', async ({
      page,
    }) => {
      const diffs = await page.evaluate(async (samples) => {
        const s = /** @type {any} */ (window).__sanitize;
        const out = [];
        for (const payload of samples) {
          const a = await s.insert(payload);
          const b = await s.insert(payload, { native: false });
          if (a.html !== b.html) out.push({ payload, native: a.html, fallback: b.html });
        }
        return out;
      }, BENIGN);
      expect(diffs).toEqual([]);
    });

    test('links get rel and lose target; the fallback chunk loads only when needed', async ({
      page,
    }) => {
      const chunks = [];
      page.on('request', (r) => {
        if (/dompurify/i.test(r.url())) chunks.push(r.url());
      });
      const native = await page.evaluate(() => /** @type {any} */ (window).__sanitize.native);
      const r = await page.evaluate(
        (b) => /** @type {any} */ (window).__sanitize.insert(b),
        BENIGN[0],
      );
      expect(r.html).toBe(
        '<p>Hello <b>world</b> <a href="https://example.com/" rel="noopener noreferrer">link</a></p>',
      );
      expect(chunks.length > 0).toBe(!native);
    });

    test('svg profile keeps a diagram and drops script and handlers', async ({ page }) => {
      const r = await page.evaluate(() =>
        /** @type {any} */ (window).__sanitize.insert(
          '<svg viewBox="0 0 4 4" onload="window.__x=1"><path d="M0 0L4 4" stroke="#000"/><script>window.__x=1</script></svg>',
          { profile: 'svg' },
        ),
      );
      expect(r.fired).toBeNull();
      expect(r.html).toBe('<svg viewBox="0 0 4 4"><path d="M0 0L4 4" stroke="#000"></path></svg>');
    });
  });
}
