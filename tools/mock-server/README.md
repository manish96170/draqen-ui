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
| `relmanager` | `version.read`, `version.manage`, `release.read`, `release.manage` (Releases page: everything) |
| `relreader` | `version.read`, `release.read` (Releases page: read only) |
| `custmanager` | `customer.read`, `customer.create`, `customer.edit`, `customer.financial.read` (Customers page: everything) |
| `custreader` | `customer.read` (Customers page: read only) |
| anything else | none (a plain member who can only read) |

## Cycles

`cycles.mjs` serves `GET/POST /v1/cycles`, `GET/DELETE /v1/cycles/{id}`, `/capacity` and `/complete-preview`. Team `ENG` is seeded with a completed, a current and an upcoming cycle; `OPS` has none.

## Fields

`fields.mjs` serves `GET/POST /v1/fields`, `GET/PATCH /v1/fields/{id}`, `PUT /v1/fields/{id}/options`, `POST /v1/fields/{id}/archive|restore`, `GET /v1/fields/{id}/usage`, `GET /v1/field-configs` (workspace matrix with a draft of two changed cells) and `DELETE /v1/field-configs/draft`. Three built-in fields, one role field and three custom fields (one archived) are seeded.
`workflows.mjs` serves `GET/PATCH /v1/workflows/{id}` (draft ops `status.update`, `status.set_sla_pause`, `transition.upsert`; `expected_draft_version` and `Idempotency-Key` replay), `DELETE /v1/workflows/{id}/draft`, `POST /v1/workflows/{id}/validate|publish|archive|restore`, `GET /v1/gate-types` and `GET/PUT /v1/statuses/{id}/visibility`. One workflow, `00000000-0000-4000-8000-000000000a01` (Support, four statuses, three transitions), is seeded; the unmounted `listWorkflows` is not served.

## Releases

`versions.mjs` serves `GET/POST /v1/versions`, `GET/PATCH/DELETE /v1/versions/{id}` and `GET /v1/versions/{id}/issues` (`kind=fix|affects`). Four versions are seeded: Aurora 1.0 (released, cannot be deleted), Aurora 1.1 (in progress, team ENG, four fix issues), Aurora 2.0 (planned) and Legacy 0.9 (archived).

## Customers

`customers.mjs` serves `GET/POST /v1/customers` (search `q`, `order_by`, `order_dir`, `include_archived`, keyset `first` and `after`, `count`), `GET/PATCH /v1/customers/{id}` (uuid or slug, `expected_version`), `POST /v1/customers/{id}/archive`, `GET .../summary|contacts|domains|notes` and `GET /v1/customer-tiers`. 52 customers are seeded (Acme Corp with contacts, a domain and a note, Globex, Initech a prospect, Legacy Ltd archived, and 48 fillers so the list needs a second page).
