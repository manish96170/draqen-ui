# Mock API (dev and e2e only)

Plain `node:http` server behind the Vite proxy (`/v1`, `/__mock`). `npm run mock` runs it alone. A test picks its own state with the `x-mock-scope` header or `?scope=`.

## Mock identities

The host token `mock:<email>` (dev, test and e2e builds only) adopts an identity by the part before `@` (see `src/features/auth/gate/mock-provider.js`):

| Name | Permissions |
|---|---|
| `admin`, `multi` | `workspace.admin`, `admin.access` |
| `planner` | `cycle.read`, `cycle.manage`, `cycle.complete` (Cycles page: create, delete, completion preview) |
| `fieldadmin` | `field.definition.read`, `field.definition.manage`, `field.usage.read`, `field.config.read`, `field.config.edit` (Fields page: everything) |
| `fieldreader` | `field.definition.read` (Fields page: read only) |
| anything else | none (a plain member who can only read) |

## Cycles

`cycles.mjs` serves `GET/POST /v1/cycles`, `GET/DELETE /v1/cycles/{id}`, `/capacity` and `/complete-preview`. Team `ENG` is seeded with a completed, a current and an upcoming cycle; `OPS` has none.

## Fields

`fields.mjs` serves `GET/POST /v1/fields`, `GET/PATCH /v1/fields/{id}`, `PUT /v1/fields/{id}/options`, `POST /v1/fields/{id}/archive|restore`, `GET /v1/fields/{id}/usage`, `GET /v1/field-configs` (workspace matrix with a draft of two changed cells) and `DELETE /v1/field-configs/draft`. Three built-in fields, one role field and three custom fields (one archived) are seeded.
