# draqen-ui

Frontend, built as an embeddable module (`mount(el, props)`) that the host dashboard lazy-loads. See `../docs/adr/003-ui-embedding.md`.
Status: docs only, no code yet.

Status: planning/prototype, private repository, not yet published.

## Status and licence

- **Status:** pre-release, under active development. Content may change without notice.
- **Licence:** proprietary, all rights reserved. The source is visible for review and evaluation only. No open-source licence is granted, and there is no permission to use, run, deploy, host, copy, modify or distribute it without a separate paid licence agreement.
- **Draft:** the [LICENSE](LICENSE) is a DRAFT pending legal review and is not legal advice.
- **Security:** see [SECURITY.md](SECURITY.md) for private vulnerability reporting.

### Licence detail

Proprietary, all rights reserved. A separate paid licence agreement is required to use, run, deploy, host, copy, modify or distribute this software. Reading the source for evaluation is allowed under the terms in [LICENSE](LICENSE) (DRAFT, pending legal review). Third-party components: see [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

## Working in parallel lanes

Work is split by path so that lanes rarely touch the same files. Ownership is in [.github/CODEOWNERS](.github/CODEOWNERS).

- **Feature lane:** one folder per feature, `src/features/<name>/`. A feature imports only the `@/platform` and `@/ui-kit` barrels and its own files, never another feature (enforced by ESLint).
- **Adding a feature:** create `src/features/<id>/feature.js` with `defineFeature`, then run `npm run check:registry`. The index `src/features/index.generated.js` is generated and git-ignored: every dev, build, test and lint script creates it, so there is nothing to commit or to resolve. See [src/platform/features/README.md](src/platform/features/README.md).
- **Platform lane:** `src/platform/**`. **Design-system lane:** `src/ui-kit/**`, with tokens in `src/ui-kit/tokens/**`.
- **Shared files** (`package.json`, `package-lock.json`, `locales/**`, `.github/**`) have a single owner, so keep changes to them small and separate from feature work. Add dependencies in their own PR.
- **Strings:** a feature writes only keys in its own namespace, `locales/en/<ns>.json` first. `npm run check:i18n` checks key shape and parity with `en`.
- **Before a PR:** run `npm ci`, `npm run lint`, `npm test`, `npm run build` and `npm run size`. CI runs the same, plus `npm run test:e2e`. Node is pinned in `.tool-versions`.

## `<draqen-app>`: mount modes, browsers and host side effects

Spec: F26 9.2, ADR-016. The entry `dist/draqen-ui.js` only defines the element (about 1.2 KB gz, no React). React, React Aria, the shell and its CSS load on first connect.

### Mount modes (one per page)

| Mode   | When                                                                                       | Result                                                                                                       |
| ------ | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| shadow | `embedded` attribute (or `mode="embedded"` / `"fullscreen"`) **and** `attachShadow` exists | open shadow root; styles in `adoptedStyleSheets` (a `<style>` inside the root when `replaceSync` is missing) |
| light  | everything else: standalone PWA, Capacitor, Tauri, or no `attachShadow`                    | no shadow root; `<style>` inside the app's own root element, never in `document.head`                        |

`mount="shadow|light"` forces a mode (shadow still needs `attachShadow`). The mode is fixed at first connect.
React Aria's `enableShadowDOM()` is a **page-global, one-way flag**, so the page has **one** mount mode: a second `<draqen-app>` that asks for another mode logs a warning and uses the page's mode.

Light mode survives hostile host CSS (`* { font-family: ... !important }`, `button { all: unset }`, a colliding `.dq-btn`) like this:

- A build-time PostCSS step (`tools/dq-css.mjs`, wired by `tools/vite-plugin-dq-css.mjs`; `import css from './x.css?dq'`) emits three variants from one plain-CSS source: `shadow` (as written), `layered` and `plain`.
- The light variants prefix every selector with `.dq-root`, rewrite `:host` to `draqen-app`, and mark every declaration `!important` (except `@keyframes` and `@font-face`). `layered` wraps it all in `@layer dq`, which beats unlayered host `!important`; `plain` is used when `CSSLayerBlockRule` is missing.
- `@scope` is not used. The prefix gives the same result inside the browser floors and `CSSScopeRule` is missing from most of them.
- Because a host `all: unset` wipes any property we leave unset, **every component declares its full property set** (see `.dq-btn` in `src/platform/shell/shell.css`).
- Component CSS never sets `position`, `top`, `left`, `right`, `bottom` or `inset` (React Aria positions with inline styles; only `host.css` places the host element), never uses `@property` or `:host-context`, and never puts `container-type` on the layer root. `check-css.test.js` enforces this.
- The font stack is set on the inner `.dq-root` wrapper, not on the host.

Overlays render into `.dq-layer-root`, a container inside the app root (`UNSAFE_PortalProvider` `getContainer`), not into `document.body`.

### Browser floors

Safari and iOS 16.4+, Chrome and Android WebView 109+, Firefox ESR 115+ (also in `browserslist` in `package.json`). Chromium runs on every PR. Firefox and WebKit run in the separate, non-required CI job `e2e-browsers` (PRs and weekly); locally run `E2E_BROWSERS=firefox,webkit npm run test:e2e` after `npx playwright install firefox webkit`.

### Host side effects (the known leaks)

The element writes only inside itself. React Aria (pinned to exact versions) touches the host page in these ways; `e2e/tests/shell/mount-modes.spec.js` asserts that nothing else does:

- **`document.head`:** one `<style id="react-aria-pressable-style">` (an `@layer` rule), added the first time a React Aria widget loads and never removed.
- **`document.body`:** the live announcer `<div>`, prepended to `document.body` when a message is first announced. It is the only node added to body.
- **While an overlay is open:** React Aria marks the host's other content `inert` / `aria-hidden` and sets `overflow: hidden` on `<html>`. Both are restored on close.

`src/platform/shell/rac-shadow.js` is the only module that imports React Aria's private `enableShadowDOM` flag; its test fails when the private path or the behaviour changes.
