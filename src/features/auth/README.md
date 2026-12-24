# features/auth

Owner feature: F01 (docs/features/F01-*.md, section 9 UI design).
Contents (created by that feature's work units): `feature.js` (routes, entities, shortcuts), `shortcuts.json`, `i18n/<lang>.json`, components <= 150 lines.
Import only `@/platform` and `@/ui-kit`; never another feature (Biome `noRestrictedImports` and the `no-cross-feature-import` plugin).

## Auth gate (F01-U20, mock session)

`gate/`: `AuthGate` (sign-in, blocked, no-access screens, sign-out bar), `session-service.js` (token source and `session` slice), `mock-provider.js` (in-memory identity, no storage, no API). A host sets `el.tokenProvider = ({ forceRefresh }) => Promise<string | { token, expiresAt }>`: the host then owns the session (no sign-in form, no sign-out) and the same provider feeds the http bearer token and the one 401 refresh. Without a provider the mock sign-in is used (see Mock identities). A 401 that survives the refresh ends the session and emits `draqen:auth-error`.

### Mock identities

The part before the `@` picks the outcome (`mock-provider.js`, `profileOf`); use `<name>@example.test`.

| Email                          | Result                                                                                                                             |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| `admin@`                       | Admin member: `workspace.admin` and `admin.access`, one workspace                                                                  |
| `multi@`                       | Admin in two workspaces (`Demo workspace`, `Second workspace`): the Switch workspace entry and `O W`                               |
| `customer@`                    | Customer (`memberType` `customer`): reduced layout, no workspace menu, no help menu unless the host sets `features.help.customers` |
| `member@` (and any other name) | Plain member, no admin atoms, one workspace                                                                                        |
| `noaccess@`                    | Signed in, no workspace: the no-access screen                                                                                      |

Host token `mock:<email>` (for example `el.tokenProvider = async () => 'mock:multi@example.test'`) adopts that identity without the sign-in form. It works only when `import.meta.env.DEV` is true (dev server, vitest, the e2e suite); a production build treats it as an opaque token and adopts the default member. Any other host token also adopts the default member.
