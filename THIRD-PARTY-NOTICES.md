# Third-party notices: draqen-ui

Generated from package-lock.json by scripts/gen-third-party-notices.mjs (`npm run gen:notices`; CI runs `npm run check:notices`). 32 runtime and 644 dev-only distinct name/version entries. The `dev` flag of the lockfile decides the table; a build tool that a runtime package lists as a dependency or optional peer can appear under runtime without being in the shipped bundle. Licence strings come from the lockfile `license` fields (npm registry metadata); entries without one are read by hand in scripts/notices-data.json.

Each component stays under its own licence; the Draqen Commercial Licence (see LICENSE) does not apply to them. Full licence texts are in each package's own LICENSE file (`node_modules/<name>/`). Copyright lines come from those files for packages listed in scripts/notices-data.json; other entries point to the package LICENSE file.

Attributions required (permissive licences): MIT and ISC (keep the copyright and permission notice), BSD-2/3-Clause (reproduce the notice and conditions in documentation for binary or bundled redistribution), Apache-2.0 (keep the licence and any NOTICE), Unlicense (none), 0BSD (none). Weak copyleft: none at runtime (dompurify is offered under MPL-2.0 OR Apache-2.0 and is used under Apache-2.0); axe-core (MPL-2.0) is dev only and not shipped.

## Runtime dependencies (shipped)

| Package | Version | Licence | Copyright line |
|---|---|---|---|
| @floating-ui/core | 1.8.1 | MIT | see LICENSE in the package |
| @floating-ui/dom | 1.8.1 | MIT | see LICENSE in the package |
| @floating-ui/utils | 0.2.13 | MIT | see LICENSE in the package |
| @internationalized/date | 3.12.4 | Apache-2.0 | Copyright 2019 Adobe |
| @internationalized/number | 3.6.10 | Apache-2.0 | Copyright 2019 Adobe |
| @internationalized/string | 3.2.10 | Apache-2.0 | Copyright 2019 Adobe |
| @react-types/shared | 3.37.1 | Apache-2.0 | Copyright 2019 Adobe |
| @reduxjs/toolkit | 2.16.0 | MIT | Copyright (c) 2018 Mark Erikson |
| @standard-schema/spec | 1.1.0 | MIT | Copyright (c) 2024 Colin McDonnell |
| @standard-schema/utils | 0.3.0 | MIT | Copyright (c) 2024 Fabian Hiller |
| @swc/helpers | 0.5.24 | Apache-2.0 | Copyright 2024 SWC contributors. |
| @types/react | 19.3.3 | MIT | Copyright (c) Microsoft Corporation. |
| @types/trusted-types | 2.0.7 | MIT | see LICENSE in the package |
| @types/use-sync-external-store | 0.0.6 | MIT | Copyright (c) Microsoft Corporation. |
| aria-hidden | 1.2.6 | MIT | Copyright (c) 2017 Anton Korzunov |
| client-only | 0.0.1 | MIT | none stated (the package ships no LICENSE file) |
| clsx | 2.1.1 | MIT | Copyright (c) Luke Edwards |
| csstype | 3.2.4 | MIT | Copyright (c) 2017-2018 Fredrik Nicol |
| dompurify | 3.5.1 | (MPL-2.0 OR Apache-2.0) | see LICENSE in the package |
| immer | 11.2.14 | MIT | Copyright (c) 2017 Michel Weststrate |
| react | 19.3.1 | MIT | Copyright (c) Meta Platforms, Inc. and affiliates. |
| react-aria | 3.54.0 | Apache-2.0 | Copyright 2019 Adobe |
| react-aria-components | 1.23.0 | Apache-2.0 | Copyright 2019 Adobe |
| react-dom | 19.3.1 | MIT | Copyright (c) Meta Platforms, Inc. and affiliates. |
| react-redux | 9.3.1 | MIT | Copyright (c) 2015-present Dan Abramov |
| react-stately | 3.52.0 | Apache-2.0 | Copyright 2019 Adobe |
| redux | 5.0.1 | MIT | Copyright (c) 2015-present Dan Abramov |
| redux-thunk | 3.1.0 | MIT | Copyright (c) 2015-present Dan Abramov |
| reselect | 5.3.0 | MIT | Copyright (c) 2015-2018 Reselect Contributors |
| scheduler | 0.28.0 | MIT | Copyright (c) Meta Platforms, Inc. and affiliates. |
| tslib | 2.9.1 | 0BSD | Copyright (c) Microsoft Corporation. |
| use-sync-external-store | 1.7.0 | MIT | Copyright (c) Meta Platforms, Inc. and affiliates. |

## Development and build tooling (not shipped in runtime bundles)

| Package | Version | Licence |
|---|---|---|
| @ampproject/remapping | 2.3.0 | Apache-2.0 |
| @apidevtools/json-schema-ref-parser | 11.7.2 | MIT |
| @apidevtools/json-schema-ref-parser | 14.0.1 | MIT |
| @apidevtools/openapi-schemas | 2.1.0 | MIT |
| @apidevtools/swagger-methods | 3.0.2 | MIT |
| @apidevtools/swagger-parser | 10.1.1 | MIT |
| @apidevtools/swagger-parser | 12.1.0 | MIT |
| @asamuzakjp/css-color | 3.2.0 | MIT |
| @babel/code-frame | 7.29.17 | MIT |
| @babel/compat-data | 7.29.17 | MIT |
| @babel/core | 7.29.17 | MIT |
| @babel/generator | 7.29.17 | MIT |
| @babel/helper-compilation-targets | 7.29.17 | MIT |
| @babel/helper-globals | 7.29.17 | MIT |
| @babel/helper-module-imports | 7.29.17 | MIT |
| @babel/helper-module-transforms | 7.29.17 | MIT |
| @babel/helper-plugin-utils | 7.29.17 | MIT |
| @babel/helper-string-parser | 7.29.17 | MIT |
| @babel/helper-validator-identifier | 7.29.17 | MIT |
| @babel/helper-validator-option | 7.29.17 | MIT |
| @babel/helpers | 7.29.17 | MIT |
| @babel/parser | 7.29.18 | MIT |
| @babel/plugin-transform-react-jsx-self | 7.29.7 | MIT |
| @babel/plugin-transform-react-jsx-source | 7.29.7 | MIT |
| @babel/runtime | 7.29.17 | MIT |
| @babel/template | 7.29.17 | MIT |
| @babel/traverse | 7.29.18 | MIT |
| @babel/types | 7.29.18 | MIT |
| @bcoe/v8-coverage | 1.0.2 | MIT |
| @biomejs/biome | 2.6.12 | MIT OR Apache-2.0 |
| @biomejs/cli-android-arm64 | 2.6.12 | MIT OR Apache-2.0 |
| @biomejs/cli-android-x64 | 2.6.12 | MIT OR Apache-2.0 |
| @biomejs/cli-darwin-arm64 | 2.6.12 | MIT OR Apache-2.0 |
| @biomejs/cli-darwin-x64 | 2.6.12 | MIT OR Apache-2.0 |
| @biomejs/cli-linux-arm64 | 2.6.12 | MIT OR Apache-2.0 |
| @biomejs/cli-linux-arm64-musl | 2.6.12 | MIT OR Apache-2.0 |
| @biomejs/cli-linux-x64 | 2.6.12 | MIT OR Apache-2.0 |
| @biomejs/cli-linux-x64-musl | 2.6.12 | MIT OR Apache-2.0 |
| @biomejs/cli-win32-arm64 | 2.6.12 | MIT OR Apache-2.0 |
| @biomejs/cli-win32-x64 | 2.6.12 | MIT OR Apache-2.0 |
| @csstools/color-helpers | 5.1.0 | MIT-0 |
| @csstools/css-calc | 2.1.4 | MIT |
| @csstools/css-color-parser | 3.1.0 | MIT |
| @csstools/css-parser-algorithms | 3.0.5 | MIT |
| @csstools/css-tokenizer | 3.0.4 | MIT |
| @esbuild/aix-ppc64 | 0.25.12 | MIT |
| @esbuild/android-arm | 0.25.12 | MIT |
| @esbuild/android-arm64 | 0.25.12 | MIT |
| @esbuild/android-x64 | 0.25.12 | MIT |
| @esbuild/darwin-arm64 | 0.25.12 | MIT |
| @esbuild/darwin-x64 | 0.25.12 | MIT |
| @esbuild/freebsd-arm64 | 0.25.12 | MIT |
| @esbuild/freebsd-x64 | 0.25.12 | MIT |
| @esbuild/linux-arm | 0.25.12 | MIT |
| @esbuild/linux-arm64 | 0.25.12 | MIT |
| @esbuild/linux-ia32 | 0.25.12 | MIT |
| @esbuild/linux-loong64 | 0.25.12 | MIT |
| @esbuild/linux-mips64el | 0.25.12 | MIT |
| @esbuild/linux-ppc64 | 0.25.12 | MIT |
| @esbuild/linux-riscv64 | 0.25.12 | MIT |
| @esbuild/linux-s390x | 0.25.12 | MIT |
| @esbuild/linux-x64 | 0.25.12 | MIT |
| @esbuild/netbsd-arm64 | 0.25.12 | MIT |
| @esbuild/netbsd-x64 | 0.25.12 | MIT |
| @esbuild/openbsd-arm64 | 0.25.12 | MIT |
| @esbuild/openbsd-x64 | 0.25.12 | MIT |
| @esbuild/openharmony-arm64 | 0.25.12 | MIT |
| @esbuild/sunos-x64 | 0.25.12 | MIT |
| @esbuild/win32-arm64 | 0.25.12 | MIT |
| @esbuild/win32-ia32 | 0.25.12 | MIT |
| @esbuild/win32-x64 | 0.25.12 | MIT |
| @exodus/schemasafe | 1.3.0 | MIT |
| @inquirer/ansi | 2.1.2 | MIT |
| @inquirer/confirm | 6.4.2 | MIT |
| @inquirer/core | 12.1.2 | MIT |
| @inquirer/figures | 2.1.1 | MIT |
| @inquirer/type | 4.3.2 | MIT |
| @isaacs/cliui | 8.0.2 | ISC |
| @istanbuljs/schema | 0.1.6 | MIT |
| @jridgewell/gen-mapping | 0.3.13 | MIT |
| @jridgewell/remapping | 2.3.5 | MIT |
| @jridgewell/resolve-uri | 3.1.3 | MIT |
| @jridgewell/sourcemap-codec | 1.6.0 | MIT |
| @jridgewell/trace-mapping | 0.3.31 | MIT |
| @jsdevtools/ono | 7.1.3 | MIT |
| @ladle/react | 5.1.1 | MIT |
| @ladle/react-context | 1.0.1 | MIT |
| @mdx-js/mdx | 3.1.1 | MIT |
| @mdx-js/react | 3.1.1 | MIT |
| @mswjs/interceptors | 0.41.9 | MIT |
| @nodelib/fs.scandir | 2.1.5 | MIT |
| @nodelib/fs.stat | 2.0.5 | MIT |
| @nodelib/fs.walk | 1.2.8 | MIT |
| @oazapfts/runtime | 1.2.0 | MIT |
| @open-draft/deferred-promise | 2.2.0 | MIT |
| @open-draft/deferred-promise | 3.0.0 | MIT |
| @open-draft/logger | 0.3.0 | MIT |
| @open-draft/until | 2.1.0 | MIT |
| @pkgjs/parseargs | 0.11.0 | MIT |
| @playwright/test | 1.65.2 | Apache-2.0 |
| @rolldown/pluginutils | 1.0.0-beta.27 | MIT |
| @rollup/rollup-android-arm-eabi | 4.70.1 | MIT |
| @rollup/rollup-android-arm64 | 4.70.1 | MIT |
| @rollup/rollup-android-x64 | 4.70.1 | MIT |
| @rollup/rollup-darwin-arm64 | 4.70.1 | MIT |
| @rollup/rollup-darwin-x64 | 4.70.1 | MIT |
| @rollup/rollup-freebsd-arm64 | 4.70.1 | MIT |
| @rollup/rollup-freebsd-x64 | 4.70.1 | MIT |
| @rollup/rollup-linux-arm-gnueabihf | 4.70.1 | MIT |
| @rollup/rollup-linux-arm-musleabihf | 4.70.1 | MIT |
| @rollup/rollup-linux-arm64-gnu | 4.70.1 | MIT |
| @rollup/rollup-linux-arm64-musl | 4.70.1 | MIT |
| @rollup/rollup-linux-loong64-gnu | 4.70.1 | MIT |
| @rollup/rollup-linux-loong64-musl | 4.70.1 | MIT |
| @rollup/rollup-linux-ppc64-gnu | 4.70.1 | MIT |
| @rollup/rollup-linux-ppc64-musl | 4.70.1 | MIT |
| @rollup/rollup-linux-riscv64-gnu | 4.70.1 | MIT |
| @rollup/rollup-linux-riscv64-musl | 4.70.1 | MIT |
| @rollup/rollup-linux-s390x-gnu | 4.70.1 | MIT |
| @rollup/rollup-linux-x64-gnu | 4.70.1 | MIT |
| @rollup/rollup-linux-x64-musl | 4.70.1 | MIT |
| @rollup/rollup-openbsd-x64 | 4.70.1 | MIT |
| @rollup/rollup-openharmony-arm64 | 4.70.1 | MIT |
| @rollup/rollup-win32-arm64-msvc | 4.70.1 | MIT |
| @rollup/rollup-win32-ia32-msvc | 4.70.1 | MIT |
| @rollup/rollup-win32-x64-gnu | 4.70.1 | MIT |
| @rollup/rollup-win32-x64-msvc | 4.70.1 | MIT |
| @rtk-query/codegen-openapi | 2.2.0 | MIT |
| @sindresorhus/merge-streams | 2.3.0 | MIT |
| @size-limit/file | 11.2.0 | MIT |
| @swc/core | 1.16.30 | Apache-2.0 |
| @swc/core-darwin-arm64 | 1.16.30 | Apache-2.0 AND MIT |
| @swc/core-darwin-x64 | 1.16.30 | Apache-2.0 AND MIT |
| @swc/core-linux-arm-gnueabihf | 1.16.30 | Apache-2.0 |
| @swc/core-linux-arm64-gnu | 1.16.30 | Apache-2.0 AND MIT |
| @swc/core-linux-arm64-musl | 1.16.30 | Apache-2.0 AND MIT |
| @swc/core-linux-ppc64-gnu | 1.16.30 | Apache-2.0 AND MIT |
| @swc/core-linux-s390x-gnu | 1.16.30 | Apache-2.0 AND MIT |
| @swc/core-linux-x64-gnu | 1.16.30 | Apache-2.0 AND MIT |
| @swc/core-linux-x64-musl | 1.16.30 | Apache-2.0 AND MIT |
| @swc/core-win32-arm64-msvc | 1.16.30 | Apache-2.0 AND MIT |
| @swc/core-win32-ia32-msvc | 1.16.30 | Apache-2.0 AND MIT |
| @swc/core-win32-x64-msvc | 1.16.30 | Apache-2.0 AND MIT |
| @swc/counter | 0.1.3 | Apache-2.0 |
| @swc/types | 0.1.28 | Apache-2.0 |
| @types/babel__core | 7.20.5 | MIT |
| @types/babel__generator | 7.27.0 | MIT |
| @types/babel__template | 7.4.4 | MIT |
| @types/babel__traverse | 7.28.0 | MIT |
| @types/chai | 5.2.3 | MIT |
| @types/debug | 4.1.13 | MIT |
| @types/deep-eql | 4.0.2 | MIT |
| @types/estree | 1.0.11 | MIT |
| @types/estree-jsx | 1.0.5 | MIT |
| @types/hast | 3.0.5 | MIT |
| @types/js-yaml | 4.0.9 | MIT |
| @types/json-schema | 7.0.15 | MIT |
| @types/mdast | 4.0.4 | MIT |
| @types/mdx | 2.0.14 | MIT |
| @types/ms | 2.1.0 | MIT |
| @types/node | 26.6.11 | MIT |
| @types/prismjs | 1.26.6 | MIT |
| @types/react-dom | 19.3.0 | MIT |
| @types/set-cookie-parser | 2.4.10 | MIT |
| @types/statuses | 2.0.6 | MIT |
| @types/unist | 2.0.11 | MIT |
| @types/unist | 3.0.3 | MIT |
| @ungap/structured-clone | 1.4.0 | ISC |
| @vitejs/plugin-react | 4.7.0 | MIT |
| @vitejs/plugin-react-swc | 3.11.0 | MIT |
| @vitest/coverage-v8 | 3.2.7 | MIT |
| @vitest/expect | 3.2.7 | MIT |
| @vitest/mocker | 3.2.7 | MIT |
| @vitest/pretty-format | 3.2.7 | MIT |
| @vitest/runner | 3.2.7 | MIT |
| @vitest/snapshot | 3.2.7 | MIT |
| @vitest/spy | 3.2.7 | MIT |
| @vitest/utils | 3.2.7 | MIT |
| accepts | 1.3.9 | MIT |
| acorn | 8.19.0 | MIT |
| acorn-jsx | 5.3.2 | MIT |
| agent-base | 7.1.4 | MIT |
| ajv | 8.21.0 | MIT |
| ajv-draft-04 | 1.0.0 | MIT |
| ansi-align | 3.0.1 | ISC |
| ansi-regex | 5.0.1 | MIT |
| ansi-regex | 6.6.0 | MIT |
| ansi-styles | 4.3.0 | MIT |
| ansi-styles | 6.2.3 | MIT |
| argparse | 2.0.1 | Python-2.0 |
| assertion-error | 2.0.1 | MIT |
| ast-v8-to-istanbul | 0.3.12 | MIT |
| astring | 1.9.0 | MIT |
| axe-core | 4.14.1 | MPL-2.0 |
| bail | 2.0.2 | MIT |
| balanced-match | 1.0.2 | MIT |
| balanced-match | 4.0.4 | MIT |
| baseline-browser-mapping | 2.11.43 | Apache-2.0 |
| bcp-47-match | 2.0.3 | MIT |
| boolbase | 1.0.0 | ISC |
| boxen | 8.0.1 | MIT |
| brace-expansion | 2.1.8 | MIT |
| brace-expansion | 5.1.4 | MIT |
| braces | 3.0.3 | MIT |
| browserslist | 4.29.6 | MIT |
| bundle-name | 4.1.1 | MIT |
| bytes-iec | 3.1.1 | MIT |
| cac | 6.7.14 | MIT |
| cache-content-type | 1.0.1 | MIT |
| call-bind-apply-helpers | 1.0.2 | MIT |
| call-bound | 1.0.4 | MIT |
| call-me-maybe | 1.0.2 | MIT |
| camelcase | 8.0.0 | MIT |
| caniuse-lite | 1.0.30001832 | CC-BY-4.0 |
| ccount | 2.0.1 | MIT |
| chai | 5.3.3 | MIT |
| chalk | 5.6.2 | MIT |
| character-entities | 2.0.2 | MIT |
| character-entities-html4 | 2.1.0 | MIT |
| character-entities-legacy | 3.0.0 | MIT |
| character-reference-invalid | 2.0.1 | MIT |
| check-error | 2.1.3 | MIT |
| chokidar | 4.0.3 | MIT |
| classnames | 2.5.1 | MIT |
| cli-boxes | 3.0.0 | MIT |
| cli-width | 4.1.0 | ISC |
| cliui | 8.0.1 | ISC |
| co | 4.6.0 | MIT |
| collapse-white-space | 2.1.0 | MIT |
| color-convert | 2.0.1 | MIT |
| color-name | 1.1.4 | MIT |
| comma-separated-tokens | 2.0.3 | MIT |
| commander | 12.1.0 | MIT |
| commander | 6.2.1 | MIT |
| content-disposition | 0.5.4 | MIT |
| content-type | 1.0.5 | MIT |
| convert-source-map | 2.0.0 | MIT |
| cookie | 1.1.1 | MIT |
| cookies | 0.9.2 | MIT |
| cross-spawn | 7.1.2 | MIT |
| css-selector-parser | 3.3.0 | MIT |
| cssstyle | 4.6.0 | MIT |
| data-urls | 5.0.0 | MIT |
| debug | 4.4.3 | MIT |
| decimal.js | 10.6.0 | MIT |
| decode-named-character-reference | 1.3.0 | MIT |
| decode-uri-component | 0.5.1 | MIT |
| deep-eql | 5.0.2 | MIT |
| deep-equal | 1.0.1 | MIT |
| default-browser | 5.5.1 | MIT |
| default-browser-id | 5.0.1 | MIT |
| define-lazy-prop | 3.0.0 | MIT |
| delegates | 1.0.0 | MIT |
| depd | 1.1.2 | MIT |
| depd | 2.0.0 | MIT |
| dequal | 2.0.3 | MIT |
| destroy | 1.2.0 | MIT |
| devlop | 1.1.0 | MIT |
| direction | 2.0.1 | MIT |
| dunder-proto | 1.0.1 | MIT |
| eastasianwidth | 0.2.0 | MIT |
| ee-first | 1.1.1 | MIT |
| electron-to-chromium | 1.5.504 | ISC |
| emoji-regex | 10.6.0 | MIT |
| emoji-regex | 8.0.0 | MIT |
| emoji-regex | 9.2.2 | MIT |
| encodeurl | 1.0.4 | MIT |
| entities | 6.0.1 | BSD-2-Clause |
| entities | 9.0.0 | BSD-2-Clause |
| es-define-property | 1.0.1 | MIT |
| es-errors | 1.3.0 | MIT |
| es-module-lexer | 1.7.0 | MIT |
| es-object-atoms | 1.1.2 | MIT |
| es6-promise | 3.3.1 | MIT |
| esast-util-from-estree | 2.0.0 | MIT |
| esast-util-from-js | 2.0.1 | MIT |
| esbuild | 0.25.12 | MIT |
| escalade | 3.2.0 | MIT |
| escape-html | 1.0.3 | MIT |
| escape-string-regexp | 5.0.0 | MIT |
| estree-util-attach-comments | 3.0.0 | MIT |
| estree-util-build-jsx | 3.0.1 | MIT |
| estree-util-is-identifier-name | 3.0.0 | MIT |
| estree-util-scope | 1.0.1 | MIT |
| estree-util-to-js | 2.0.0 | MIT |
| estree-util-visit | 2.0.0 | MIT |
| estree-walker | 3.0.3 | MIT |
| expect-type | 1.4.0 | Apache-2.0 |
| extend | 3.0.2 | MIT |
| fake-indexeddb | 6.2.9 | Apache-2.0 |
| fast-deep-equal | 3.1.5 | MIT |
| fast-glob | 3.3.3 | MIT |
| fast-safe-stringify | 2.1.1 | MIT |
| fast-string-truncated-width | 3.0.3 | MIT |
| fast-string-width | 3.0.2 | MIT |
| fast-uri | 3.1.9 | BSD-3-Clause |
| fast-wrap-ansi | 0.2.4 | MIT |
| fastq | 1.20.3 | ISC |
| fdir | 6.5.0 | MIT |
| fill-range | 7.1.1 | MIT |
| filter-obj | 5.1.0 | MIT |
| foreground-child | 3.3.1 | ISC |
| fresh | 0.5.2 | MIT |
| fsevents | 2.3.3 | MIT |
| function-bind | 1.1.2 | MIT |
| generator-function | 2.0.1 | MIT |
| gensync | 1.0.0-beta.2 | MIT |
| get-caller-file | 2.0.5 | ISC |
| get-east-asian-width | 1.7.0 | MIT |
| get-intrinsic | 1.3.0 | MIT |
| get-port | 7.2.0 | MIT |
| get-proto | 1.0.1 | MIT |
| glob | 10.5.0 | ISC |
| glob-parent | 5.1.2 | ISC |
| globby | 14.1.0 | MIT |
| globrex | 0.1.2 | MIT |
| gopd | 1.2.0 | MIT |
| graphql | 16.15.0 | MIT |
| has-flag | 4.0.0 | MIT |
| has-symbols | 1.1.0 | MIT |
| has-tostringtag | 1.0.2 | MIT |
| hasown | 2.0.4 | MIT |
| hast-util-classnames | 3.0.0 | MIT |
| hast-util-from-parse5 | 8.0.4 | MIT |
| hast-util-has-property | 3.0.0 | MIT |
| hast-util-parse-selector | 4.0.0 | MIT |
| hast-util-raw | 9.2.2 | MIT |
| hast-util-select | 6.0.5 | MIT |
| hast-util-to-estree | 3.1.4 | MIT |
| hast-util-to-jsx-runtime | 2.3.7 | MIT |
| hast-util-to-parse5 | 8.0.2 | MIT |
| hast-util-to-string | 3.0.1 | MIT |
| hast-util-whitespace | 3.0.0 | MIT |
| hastscript | 9.0.3 | MIT |
| headers-polyfill | 5.0.1 | MIT |
| history | 5.3.0 | MIT |
| html-encoding-sniffer | 4.0.0 | MIT |
| html-escaper | 2.0.2 | MIT |
| html-void-elements | 3.0.0 | MIT |
| http-assert | 1.5.0 | MIT |
| http-errors | 1.8.1 | MIT |
| http-proxy-agent | 7.0.2 | MIT |
| http2-client | 1.3.5 | MIT |
| https-proxy-agent | 7.0.6 | MIT |
| iconv-lite | 0.6.3 | MIT |
| ignore | 7.0.17 | MIT |
| inherits | 2.0.4 | ISC |
| inline-style-parser | 0.2.9 | MIT |
| is-alphabetical | 2.0.1 | MIT |
| is-alphanumerical | 2.0.1 | MIT |
| is-decimal | 2.0.1 | MIT |
| is-docker | 3.0.0 | MIT |
| is-extglob | 2.1.1 | MIT |
| is-fullwidth-code-point | 3.0.0 | MIT |
| is-generator-function | 1.1.2 | MIT |
| is-glob | 4.0.3 | MIT |
| is-hexadecimal | 2.0.1 | MIT |
| is-inside-container | 1.0.0 | MIT |
| is-node-process | 1.2.0 | MIT |
| is-number | 7.0.0 | MIT |
| is-plain-obj | 4.1.0 | MIT |
| is-potential-custom-element-name | 1.0.1 | MIT |
| is-regex | 1.2.1 | MIT |
| is-wsl | 3.1.1 | MIT |
| isexe | 2.0.0 | ISC |
| istanbul-lib-coverage | 3.2.2 | BSD-3-Clause |
| istanbul-lib-report | 3.0.1 | BSD-3-Clause |
| istanbul-lib-source-maps | 5.0.6 | BSD-3-Clause |
| istanbul-reports | 3.2.0 | BSD-3-Clause |
| jackspeak | 3.4.3 | BlueOak-1.0.0 |
| jiti | 2.7.0 | MIT |
| js-tokens | 10.0.2 | MIT |
| js-tokens | 4.0.0 | MIT |
| js-tokens | 9.0.1 | MIT |
| js-yaml | 4.3.3 | MIT |
| jsdom | 26.1.0 | MIT |
| jsesc | 3.1.0 | MIT |
| json-schema-traverse | 1.0.0 | MIT |
| json5 | 2.2.3 | MIT |
| keygrip | 1.1.0 | MIT |
| koa | 2.16.4 | MIT |
| koa-compose | 4.1.0 | MIT |
| koa-convert | 2.0.0 | MIT |
| lilconfig | 3.1.5 | MIT |
| lodash | 4.18.1 | MIT |
| lodash.camelcase | 4.3.0 | MIT |
| lodash.merge | 4.6.2 | MIT |
| longest-streak | 3.1.0 | MIT |
| loose-envify | 1.4.0 | MIT |
| loupe | 3.2.1 | MIT |
| lru-cache | 10.4.3 | ISC |
| lru-cache | 5.1.1 | ISC |
| magic-string | 0.30.21 | MIT |
| magicast | 0.3.5 | MIT |
| make-dir | 4.0.0 | MIT |
| markdown-extensions | 2.0.0 | MIT |
| markdown-table | 3.1.0 | MIT |
| math-intrinsics | 1.1.0 | MIT |
| mdast-util-find-and-replace | 3.0.5 | MIT |
| mdast-util-from-markdown | 2.1.0 | MIT |
| mdast-util-gfm | 3.1.0 | MIT |
| mdast-util-gfm-autolink-literal | 2.1.2 | MIT |
| mdast-util-gfm-footnote | 2.1.0 | MIT |
| mdast-util-gfm-strikethrough | 2.0.1 | MIT |
| mdast-util-gfm-table | 2.0.1 | MIT |
| mdast-util-gfm-task-list-item | 2.0.1 | MIT |
| mdast-util-mdx | 3.0.0 | MIT |
| mdast-util-mdx-expression | 2.0.1 | MIT |
| mdast-util-mdx-jsx | 3.2.2 | MIT |
| mdast-util-mdxjs-esm | 2.0.1 | MIT |
| mdast-util-phrasing | 4.1.0 | MIT |
| mdast-util-to-hast | 13.2.2 | MIT |
| mdast-util-to-markdown | 2.2.6 | MIT |
| mdast-util-to-string | 4.0.0 | MIT |
| media-typer | 0.3.0 | MIT |
| merge2 | 1.4.1 | MIT |
| micromark | 4.0.3 | MIT |
| micromark-core-commonmark | 2.0.4 | MIT |
| micromark-extension-gfm | 3.0.0 | MIT |
| micromark-extension-gfm-autolink-literal | 2.1.0 | MIT |
| micromark-extension-gfm-footnote | 2.1.0 | MIT |
| micromark-extension-gfm-strikethrough | 2.1.0 | MIT |
| micromark-extension-gfm-table | 2.1.2 | MIT |
| micromark-extension-gfm-tagfilter | 2.0.0 | MIT |
| micromark-extension-gfm-task-list-item | 2.1.0 | MIT |
| micromark-extension-mdx-expression | 3.0.1 | MIT |
| micromark-extension-mdx-jsx | 3.0.2 | MIT |
| micromark-extension-mdx-md | 2.0.0 | MIT |
| micromark-extension-mdxjs | 3.0.0 | MIT |
| micromark-extension-mdxjs-esm | 3.0.0 | MIT |
| micromark-factory-destination | 2.0.1 | MIT |
| micromark-factory-label | 2.0.1 | MIT |
| micromark-factory-mdx-expression | 2.0.3 | MIT |
| micromark-factory-space | 2.1.0 | MIT |
| micromark-factory-title | 2.0.1 | MIT |
| micromark-factory-whitespace | 2.0.1 | MIT |
| micromark-util-character | 2.1.1 | MIT |
| micromark-util-chunked | 2.0.1 | MIT |
| micromark-util-classify-character | 2.0.1 | MIT |
| micromark-util-combine-extensions | 2.0.1 | MIT |
| micromark-util-decode-numeric-character-reference | 2.0.2 | MIT |
| micromark-util-decode-string | 2.0.1 | MIT |
| micromark-util-edit-map | 1.0.0 | MIT |
| micromark-util-encode | 2.0.1 | MIT |
| micromark-util-events-to-acorn | 2.0.3 | MIT |
| micromark-util-html-tag-name | 2.0.1 | MIT |
| micromark-util-normalize-identifier | 2.0.1 | MIT |
| micromark-util-resolve-all | 2.0.1 | MIT |
| micromark-util-sanitize-uri | 2.0.1 | MIT |
| micromark-util-subtokenize | 2.1.0 | MIT |
| micromark-util-symbol | 2.0.1 | MIT |
| micromark-util-types | 2.0.3 | MIT |
| micromatch | 4.0.8 | MIT |
| mime-db | 1.52.0 | MIT |
| mime-types | 2.1.35 | MIT |
| minimatch | 10.2.6 | BlueOak-1.0.0 |
| minimatch | 9.0.9 | ISC |
| minimist | 1.2.8 | MIT |
| minipass | 7.1.3 | BlueOak-1.0.0 |
| ms | 2.1.3 | MIT |
| msw | 2.15.0 | MIT |
| mute-stream | 3.0.0 | ISC |
| nanoid | 3.3.20 | MIT |
| nanospinner | 1.2.2 | MIT |
| negotiator | 0.6.5 | MIT |
| node-fetch | 2.7.0 | MIT |
| node-fetch-h2 | 2.3.0 | MIT |
| node-readfiles | 0.2.0 | MIT |
| node-releases | 2.0.67 | MIT |
| nth-check | 2.1.1 | BSD-2-Clause |
| nwsapi | 2.2.28 | MIT |
| oas-kit-common | 1.0.8 | BSD-3-Clause |
| oas-linter | 3.2.2 | BSD-3-Clause |
| oas-resolver | 2.5.6 | BSD-3-Clause |
| oas-schema-walker | 1.1.5 | BSD-3-Clause |
| oas-validator | 5.0.8 | BSD-3-Clause |
| oazapfts | 6.4.0 | MIT |
| object-assign | 4.1.1 | MIT |
| on-finished | 2.4.2 | MIT |
| only | 0.0.2 | UNVERIFIED (no licence field and no licence file in the package; the package readme carries MIT text, Copyright 2012 TJ Holowaychuk) |
| open | 10.2.0 | MIT |
| openapi-types | 13.1.1 | MIT |
| outvariant | 1.4.3 | MIT |
| package-json-from-dist | 1.0.1 | BlueOak-1.0.0 |
| parse-entities | 4.0.2 | MIT |
| parse5 | 7.3.0 | MIT |
| parse5 | 8.1.1 | MIT |
| parseurl | 1.3.3 | MIT |
| path-key | 3.1.1 | MIT |
| path-scurry | 1.11.1 | BlueOak-1.0.0 |
| path-to-regexp | 6.3.0 | MIT |
| path-type | 6.0.0 | MIT |
| pathe | 2.0.3 | MIT |
| pathval | 2.0.1 | MIT |
| picocolors | 1.1.1 | ISC |
| picomatch | 2.3.2 | MIT |
| picomatch | 4.0.7 | MIT |
| playwright | 1.65.2 | Apache-2.0 |
| playwright-core | 1.65.2 | Apache-2.0 |
| postcss | 8.5.6 | MIT |
| prettier | 3.10.3 | MIT |
| prism-react-renderer | 2.4.1 | MIT |
| prop-types | 15.8.1 | MIT |
| property-information | 7.2.0 | MIT |
| punycode | 2.3.1 | MIT |
| query-string | 9.5.1 | MIT |
| queue-microtask | 1.2.3 | MIT |
| react-hotkeys-hook | 4.6.2 | MIT |
| react-inspector | 6.0.2 | MIT |
| react-is | 16.13.1 | MIT |
| react-refresh | 0.17.0 | MIT |
| readdirp | 4.1.2 | MIT |
| recma-build-jsx | 1.0.0 | MIT |
| recma-jsx | 1.0.1 | MIT |
| recma-parse | 1.0.0 | MIT |
| recma-stringify | 1.0.0 | MIT |
| reftools | 1.1.9 | BSD-3-Clause |
| rehype-class-names | 2.0.0 | MIT |
| rehype-raw | 7.0.0 | MIT |
| rehype-recma | 1.0.0 | MIT |
| remark-gfm | 4.0.1 | MIT |
| remark-mdx | 3.1.1 | MIT |
| remark-parse | 11.0.0 | MIT |
| remark-rehype | 11.1.2 | MIT |
| remark-stringify | 11.0.0 | MIT |
| require-directory | 2.1.1 | MIT |
| require-from-string | 2.0.2 | MIT |
| rettime | 0.11.13 | MIT |
| reusify | 1.1.0 | MIT |
| rollup | 4.70.1 | MIT |
| rrweb-cssom | 0.8.0 | MIT |
| run-applescript | 7.1.0 | MIT |
| run-parallel | 1.2.0 | MIT |
| safe-buffer | 5.2.1 | MIT |
| safe-regex-test | 1.1.0 | MIT |
| safer-buffer | 2.1.2 | MIT |
| saxes | 6.0.0 | ISC |
| semver | 6.3.2 | ISC |
| semver | 7.8.6 | ISC |
| set-cookie-parser | 3.2.3 | MIT |
| setprototypeof | 1.2.0 | ISC |
| shebang-command | 2.0.0 | MIT |
| shebang-regex | 3.0.0 | MIT |
| should | 13.2.3 | MIT |
| should-equal | 2.0.0 | MIT |
| should-format | 3.0.3 | MIT |
| should-type | 1.4.0 | MIT |
| should-type-adaptors | 1.1.0 | MIT |
| should-util | 1.0.1 | MIT |
| siginfo | 2.0.0 | ISC |
| signal-exit | 4.1.0 | ISC |
| size-limit | 11.2.0 | MIT |
| slash | 5.1.0 | MIT |
| source-map | 0.7.6 | BSD-3-Clause |
| source-map-js | 1.3.0 | BSD-3-Clause |
| space-separated-tokens | 2.0.2 | MIT |
| split-on-first | 3.0.0 | MIT |
| stackback | 0.0.2 | MIT |
| statuses | 1.5.0 | MIT |
| statuses | 2.0.2 | MIT |
| std-env | 3.10.0 | MIT |
| strict-event-emitter | 0.5.1 | MIT |
| string-width | 4.2.3 | MIT |
| string-width | 5.1.2 | MIT |
| string-width | 7.2.0 | MIT |
| stringify-entities | 4.0.5 | MIT |
| strip-ansi | 6.0.1 | MIT |
| strip-ansi | 7.2.0 | MIT |
| strip-literal | 3.1.0 | MIT |
| style-to-object | 2.0.2 | MIT |
| supports-color | 7.2.0 | MIT |
| swagger2openapi | 7.0.8 | BSD-3-Clause |
| symbol-tree | 3.2.4 | MIT |
| tagged-tag | 1.0.0 | MIT |
| tapable | 2.3.6 | MIT |
| test-exclude | 7.0.2 | ISC |
| tinybench | 2.9.0 | MIT |
| tinyexec | 0.3.2 | MIT |
| tinyglobby | 0.2.17 | MIT |
| tinypool | 1.1.1 | MIT |
| tinyrainbow | 2.0.0 | MIT |
| tinyspy | 4.0.6 | MIT |
| tldts | 6.1.86 | MIT |
| tldts | 7.6.6 | MIT |
| tldts-core | 6.1.86 | MIT |
| tldts-core | 7.6.6 | MIT |
| to-regex-range | 5.0.1 | MIT |
| toidentifier | 1.0.1 | MIT |
| tough-cookie | 5.1.2 | BSD-3-Clause |
| tough-cookie | 6.1.0 | BSD-3-Clause |
| tr46 | 0.0.3 | MIT |
| tr46 | 5.1.1 | MIT |
| trim-lines | 3.0.1 | MIT |
| trough | 2.2.0 | MIT |
| tsconfck | 3.1.6 | MIT |
| tsscmp | 1.0.6 | MIT |
| type-fest | 4.41.0 | (MIT OR CC0-1.0) |
| type-fest | 5.10.0 | (MIT OR CC0-1.0) |
| type-is | 1.6.18 | MIT |
| typescript | 5.9.3 | Apache-2.0 |
| undici-types | 8.9.0 | MIT |
| unicorn-magic | 0.3.0 | MIT |
| unified | 11.0.5 | MIT |
| unist-util-is | 6.0.1 | MIT |
| unist-util-position | 5.0.0 | MIT |
| unist-util-position-from-estree | 2.0.0 | MIT |
| unist-util-stringify-position | 4.0.0 | MIT |
| unist-util-visit | 5.2.0 | MIT |
| unist-util-visit-parents | 6.1.0 | MIT |
| until-async | 3.0.3 | MIT |
| update-browserslist-db | 1.4.0 | MIT |
| vary | 1.1.2 | MIT |
| vfile | 6.0.3 | MIT |
| vfile-location | 5.0.4 | MIT |
| vfile-message | 4.0.4 | MIT |
| vite | 6.4.6 | MIT |
| vite-node | 3.2.4 | MIT |
| vite-tsconfig-paths | 5.1.4 | MIT |
| vitest | 3.2.7 | MIT |
| w3c-xmlserializer | 5.0.0 | MIT |
| web-namespaces | 2.0.1 | MIT |
| webidl-conversions | 3.0.1 | BSD-2-Clause |
| webidl-conversions | 7.0.0 | BSD-2-Clause |
| whatwg-encoding | 3.1.1 | MIT |
| whatwg-mimetype | 4.0.0 | MIT |
| whatwg-url | 14.2.0 | MIT |
| whatwg-url | 5.0.0 | MIT |
| which | 2.0.2 | ISC |
| why-is-node-running | 2.3.0 | MIT |
| widest-line | 5.0.0 | MIT |
| wrap-ansi | 7.0.0 | MIT |
| wrap-ansi | 8.1.0 | MIT |
| wrap-ansi | 9.0.2 | MIT |
| ws | 8.23.1 | MIT |
| wsl-utils | 0.1.0 | MIT |
| xml-name-validator | 5.0.0 | Apache-2.0 |
| xmlchars | 2.2.0 | MIT |
| y18n | 5.0.8 | ISC |
| yallist | 3.1.1 | ISC |
| yaml | 1.10.3 | ISC |
| yargs | 17.7.3 | MIT |
| yargs-parser | 21.1.1 | ISC |
| ylru | 1.4.0 | MIT |
| zwitch | 2.0.4 | MIT |
