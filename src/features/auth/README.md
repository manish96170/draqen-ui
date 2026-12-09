# features/auth

Owner feature: F01 (docs/features/F01-*.md, section 9 UI design).
Contents (created by that feature's work units): `feature.js` (routes, entities, shortcuts), `shortcuts.json`, `i18n/<lang>.json`, components <= 150 lines.
Import only `@/platform` and `@/ui-kit`; never another feature (ESLint `no-restricted-imports`).

## Auth gate (F01-U20, mock session)

`gate/`: `AuthGate` (sign-in, blocked, no-access screens, sign-out bar), `session-service.js` (token source and `session` slice), `mock-provider.js` (in-memory identity, no storage, no API). A host sets `el.tokenProvider = ({ forceRefresh }) => Promise<string | { token, expiresAt }>`: the host then owns the session (no sign-in form, no sign-out) and the same provider feeds the http bearer token and the one 401 refresh. Without a provider the mock sign-in is used (`admin@`, `member@`, `noaccess@example.test`). A 401 that survives the refresh ends the session and emits `draqen:auth-error`.
