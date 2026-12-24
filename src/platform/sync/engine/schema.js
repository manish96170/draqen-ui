// Store layout of the browser databases (F26 8.2.1). Pure data, so scripts/schema-snapshot.mjs can load it in Node.
// Adding a store or an index means bumping the version in ../schema-version.js (CI: `npm run check:schema`).
import { QUEUE_SCHEMA_VERSION, SCHEMA_VERSION } from '../schema-version.js';
import { toV2 } from './migrations.js';
import { coreAdapters } from '../adapters/core/index.js';

/** @typedef {{ keyPath: string | string[], unique?: boolean, multiEntry?: boolean }} IndexDef */
/** @typedef {{ keyPath: string | string[] | null, autoIncrement?: boolean, indexes?: Record<string, IndexDef> }} StoreDef */
/** @typedef {{ db: IDBDatabase, tx: IDBTransaction, oldVersion: number, newVersion: number }} UpgradeContext */
/**
 * @typedef {object} SchemaDef
 * @property {'main' | 'queue'} name
 * @property {number} version
 * @property {Record<string, StoreDef>} stores
 * @property {Record<number, (ctx: UpgradeContext) => void>} [migrations] keyed by the version they upgrade TO
 * @property {(ctx: UpgradeContext) => void} [onCreate] runs once, on a brand new database
 * @property {'all' | string[]} [protect] stores that hold unsynced user data: an upgrade never drops or recreates them
 *   (it throws unless a migration handled the change), and a reset of the database keeps the rows of the listed stores
 */

/** Synced metadata (RULE-11 priority 0) plus notifications: one `e_<Type>` store each, keyed by `id`.
 * Entity keys are the Redux slices of store/entities.js. Adapters add more by bumping SCHEMA_VERSION. */
export const ENTITY_STORES = Object.freeze({
  teams: 'e_Team',
  members: 'e_Member',
  groups: 'e_Group',
  statuses: 'e_Status',
  workflows: 'e_Workflow',
  issueTypes: 'e_IssueType',
  labels: 'e_Label',
  components: 'e_Component',
  projects: 'e_Project',
  milestones: 'e_Milestone',
  cycles: 'e_Cycle',
  releases: 'e_Release',
  views: 'e_View',
  fieldDefs: 'e_CustomFieldDef',
  fieldConfigs: 'e_FieldConfig',
  terminology: 'e_Terminology',
  branding: 'e_Branding',
  settings: 'e_Setting',
  prefs: 'e_Prefs',
  favorites: 'e_Favorite',
  notifications: 'e_Notification',
});

/** Issue rows: segment records (one per bootstrap chunk) plus a per-row overlay of later delta changes. */
export const ISSUE_SEGMENT_STORE = 'e_Issue_seg';
export const ISSUE_OVERLAY_STORE = 'e_Issue';

/** Shape version (`_v`) per adapter type, taken from the registered core adapters. Part of the snapshot. */
export const ADAPTER_SHAPES = Object.freeze(
  /** @type {Record<string, number>} */ (
    Object.fromEntries(coreAdapters.map((a) => [a.type, a.shapeVersion]))
  ),
);

/** @param {string} keyPath @returns {StoreDef} */
const keyed = (keyPath) => ({ keyPath });

/** @returns {Record<string, StoreDef>} */
function mainStores() {
  return {
    meta: { keyPath: null },
    ...Object.fromEntries(Object.values(ENTITY_STORES).map((s) => [s, keyed('id')])),
    [ISSUE_SEGMENT_STORE]: { keyPath: null },
    [ISSUE_OVERLAY_STORE]: keyed('id'),
    issue_details: { keyPath: 'id', indexes: { accessed_at: { keyPath: 'accessed_at' } } },
    tombstones: { keyPath: 'seq', autoIncrement: true, indexes: { at: { keyPath: 'at' } } },
    query_cache: { keyPath: 'key', indexes: { at: { keyPath: 'at' } } },
    drafts: { keyPath: 'id', indexes: { kind: { keyPath: 'kind' } } },
    kv: { keyPath: null },
  };
}

/** @param {UpgradeContext} ctx */
function onCreateMain({ tx }) {
  tx.objectStore('meta').put(Date.now(), 'created_at');
}

/** @type {SchemaDef} */
export const MAIN_SCHEMA = {
  name: 'main',
  version: SCHEMA_VERSION,
  stores: mainStores(),
  migrations: { 2: toV2 },
  onCreate: onCreateMain,
  // `drafts` holds local-only comment drafts (F26 8.2.1, F05 RULE-23): nothing on the server to re-fetch.
  protect: ['drafts'],
};

/** @type {SchemaDef} */
export const QUEUE_SCHEMA = {
  name: 'queue',
  version: QUEUE_SCHEMA_VERSION,
  stores: {
    mutations: {
      keyPath: 'seq',
      autoIncrement: true,
      indexes: {
        state: { keyPath: 'state' },
        entity: { keyPath: ['type', 'entityId'] },
        group: { keyPath: 'group' },
      },
    },
    blobs: { keyPath: 'id', indexes: { mutation_id: { keyPath: 'mutation_id' } } },
  },
  migrations: {},
  // Queued mutations and attachments exist only here until they are sent.
  protect: 'all',
};
