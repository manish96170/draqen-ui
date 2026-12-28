# Mock API (dev and e2e only)

Plain `node:http` server behind the Vite proxy (`/v1`, `/__mock`). `npm run mock` runs it alone. A test picks its own state with the `x-mock-scope` header or `?scope=`.

## Mock identities

The host token `mock:<email>` (dev, test and e2e builds only) adopts an identity by the part before `@` (see `src/features/auth/gate/mock-provider.js`):

| Name | Permissions |
|---|---|
| `admin`, `multi` | `workspace.admin`, `admin.access` |
| `planner` | `cycle.read`, `cycle.manage`, `cycle.complete` (Cycles page: create, delete, completion preview) |
| anything else | none (a plain member who can only read) |

## Cycles

`cycles.mjs` serves `GET/POST /v1/cycles`, `GET/DELETE /v1/cycles/{id}`, `/capacity` and `/complete-preview`. Team `ENG` is seeded with a completed, a current and an upcoming cycle; `OPS` has none.
