// Entity slices (F26 9.3 rules 1 and 2): one adapter state per type; the engine writes one
// `entitiesBatch` action per frame, so a thousand rows cost one reducer pass and one render.
import { createAction, createEntityAdapter } from '@reduxjs/toolkit';

export const ENTITY_TYPES = Object.freeze([
  'teams',
  'members',
  'groups',
  'statuses',
  'workflows',
  'issueTypes',
  'labels',
  'components',
  'projects',
  'milestones',
  'cycles',
  'releases',
  'views',
  'dashboards',
  'favorites',
  'fieldDefs',
  'fieldConfigs',
  'terminology',
  'branding',
  'settings',
  'prefs',
  'notifications',
  'issues',
]);

/** @typedef {{ id: string, [field: string]: any }} Row */
/** @typedef {{ upserts?: Record<string, Row[]>, removes?: Record<string, string[]> }} EntitiesBatch */

export const adapter = createEntityAdapter({ selectId: (/** @type {Row} */ e) => e.id });

/** @type {Record<string, ReturnType<typeof adapter.getInitialState>>} */
const initial = Object.fromEntries(ENTITY_TYPES.map((t) => [t, adapter.getInitialState()]));

export const entitiesBatch = createAction(
  'entities/batch',
  /** @param {EntitiesBatch} batch */ (batch) => ({ payload: batch }),
);

/**
 * Types in a batch that are not known are rejected loudly: a typo must not silently drop rows.
 * @param {Record<string, ReturnType<typeof adapter.getInitialState>>} state
 * @param {{ type: string, payload?: EntitiesBatch }} action
 */
export function entitiesReducer(state = initial, action) {
  if (!entitiesBatch.match(action)) return state;
  const { upserts = {}, removes = {} } = action.payload;
  const next = { ...state };
  for (const type of new Set([...Object.keys(removes), ...Object.keys(upserts)])) {
    if (!(type in state)) throw new Error(`unknown entity type "${type}"`);
    let s = state[type];
    if (removes[type]?.length) s = adapter.removeMany(s, removes[type]);
    if (upserts[type]?.length) s = adapter.upsertMany(s, upserts[type]);
    next[type] = s;
  }
  return next;
}

const selectors = adapter.getSelectors();

/** @param {{ entities: typeof initial } | any} state @param {string} type @param {string} id */
export const selectEntityById = (state, type, id) => selectors.selectById(state.entities[type], id);
/** @param {{ entities: typeof initial }} state @param {string} type */
export const selectEntityIds = (state, type) => state.entities[type].ids;
