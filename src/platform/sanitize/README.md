# platform/sanitize (F26-U42)

The only module that may insert an HTML string into the UI (ADR-007, design-system 6.14). The Biome plugin
`tools/biome/no-raw-html.grit` bans `dangerouslySetInnerHTML`, `innerHTML`/`outerHTML` writes, `insertAdjacentHTML`,
`setHTMLUnsafe` and `document.write` everywhere else.

- `setSanitizedHtml(el, html, {profile})`: replaces the children of `el` (light DOM element or shadow root) with sanitised nodes. Preferred: no reparse, so no mutation XSS.
- `sanitizeHtml(html, {profile})`: sanitised string. Returns `''` when the string would not survive a second parse unchanged.
- `sanitizeFragment(html, {profile, native})`: inert `DocumentFragment`. `native: false` forces the DOMPurify path.
- `toTrustedHtml(sanitized)`: wraps sanitiser output in the Trusted Types policy `draqen-sanitize`.
- Profiles (`allowlist.js`): `rich` (default, comments, markdown, diffs), `inline`, `svg` (diagrams).

Paths: native `Element.setHTML` (Chromium, Firefox 148+) with the profile allow-list, otherwise the lazy DOMPurify chunk
(Safari). Both end in `enforce.js`, so the result obeys one allow-list: no scripts, handlers, `style`, `data-*`, `srcset`;
`href` only http(s), mailto, tel or relative; `src` only http(s) or relative; `rel="noopener noreferrer"` on links;
SVG paint references only to `#fragments`; foreign namespaces, `foreignObject`, `use`, `math` removed.

Lazy only: import it with `import('@/platform/sanitize')` from a render site, never from the boot path.
