import { RuleTester } from 'eslint';
import { describe, it } from 'vitest';
import rule from './no-raw-html.js';

RuleTester.describe = describe;
RuleTester.it = it;

new RuleTester({
  languageOptions: {
    ecmaVersion: 2023,
    sourceType: 'module',
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
}).run('no-raw-html', rule, {
  valid: [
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
  ],
  invalid: [
    { code: 'const x = <div dangerouslySetInnerHTML={{ __html: h }} />;', errors: 1 },
    { code: 'h("div", { dangerouslySetInnerHTML: { __html: h } });', errors: 1 },
    { code: 'h("div", { "dangerouslySetInnerHTML": o });', errors: 1 },
    { code: 'el.innerHTML = html;', errors: 1 },
    { code: 'el.innerHTML += html;', errors: 1 },
    { code: 'el.outerHTML = html;', errors: 1 },
    { code: 'el["innerHTML"] = html;', errors: 1 },
    { code: 'this.root.innerHTML = `<b>${x}</b>`;', errors: 1 },
    { code: 'el.insertAdjacentHTML("beforeend", html);', errors: 1 },
    { code: 'el?.insertAdjacentHTML("beforeend", html);', errors: 1 },
    { code: 'el.setHTMLUnsafe(html);', errors: 1 },
    { code: 'document.write(html);', errors: 1 },
    { code: 'document.writeln(html);', errors: 1 },
  ],
});
