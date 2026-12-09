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
