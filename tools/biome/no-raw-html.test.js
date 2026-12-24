// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { countMatching } from './lint-fixture.mjs';

const RULE = /Raw HTML insertion/;
const valid = [
  'const s = el.innerHTML;',
  'console.log(document.head.innerHTML);',
  'el.textContent = html;',
  'el.replaceChildren(fragment);',
  'const html = { innerHTML: 1 }.innerHTML;',
  'el.append(node); document.writeValue(x);',
  'foo.write(x);',
  'const p = <div dangerouslySetInnerHtml />;',
  'await setSanitizedHtml(el, html);',
  'const k = { name: "innerHTML" };',
  'const a = el.innerHTML, b = el.outerHTML; use(el["innerHTML"]);',
  'if (el.innerHTML === h) go();',
  'window.document.head.append(n);',
];
const invalid = [
  'const x = <div dangerouslySetInnerHTML={{ __html: h }} />;',
  'h("div", { dangerouslySetInnerHTML: { __html: h } });',
  'h("div", { "dangerouslySetInnerHTML": o });',
  'el.innerHTML = html;',
  'el.innerHTML += html;',
  'el.outerHTML = html;',
  'el["innerHTML"] = html;',
  'this.root.innerHTML = `<b>${x}</b>`;',
  'el.insertAdjacentHTML("beforeend", html);',
  'el?.insertAdjacentHTML("beforeend", html);',
  'el.setHTMLUnsafe(html);',
  'document.write(html);',
  'document.writeln(html);',
  'el.innerHTML ||= h;',
  'el.innerHTML ??= h;',
  'el.innerHTML &&= h;',
  'el.outerHTML += h;',
  'el.outerHTML ||= h;',
  'el["outerHTML"] += h;',
  'document["write"](h);',
  "document['writeln'](h);",
  'window.document.write(h);',
  'el["insertAdjacentHTML"](h);',
  "el['insertAdjacentHTML']('beforeend', h);",
  'el?.["insertAdjacentHTML"](h);',
  'el["setHTMLUnsafe"](h);',
];
const name = (/** @type {number} */ i) => `src/platform/case-${i}.jsx`;
const files = (/** @type {string[]} */ list, dir = 'src/platform') =>
  Object.fromEntries(list.map((c, i) => [`${dir}/case-${i}.jsx`, c]));

describe('no-raw-html (Biome plugin)', () => {
  it.each(valid.map((c, i) => [c, i]))('accepts %s', (_c, i) => {
    expect(countMatching(files(valid), RULE)[name(/** @type {number} */ (i))]).toBe(0);
  });

  it.each(invalid.map((c, i) => [c, i]))('reports exactly once: %s', (_c, i) => {
    expect(countMatching(files(invalid), RULE)[name(/** @type {number} */ (i))]).toBe(1);
  });

  it('is off inside src/platform/sanitize', () => {
    const counts = countMatching(files(invalid, 'src/platform/sanitize'), RULE);
    expect(Object.values(counts).every((n) => n === 0)).toBe(true);
  });
});
