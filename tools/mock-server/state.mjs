// In-memory state of the dev/test mock API (F26 9.18). One state per scope: parallel Playwright tests send
// a different `x-mock-scope` header, so a failure knob or an expired token never leaks between tests.

/** @typedef {{ id: string, title: string, status: string, teamId: string, version: number }} Issue */

import { seedCustomers } from './customers.mjs';
import { seedCycles } from './cycles.mjs';
import { seedVersions } from './versions.mjs';
import { seedFields } from './fields.mjs';
import { seedVisibility, seedWorkflow } from './workflows.mjs';
import { createPrefsState } from '../../src/platform/prefs-ui/prefs-model.js';

const TEAMS = [
  { id: 'team-1', key: 'ENG', name: 'Engineering' },
  { id: 'team-2', key: 'OPS', name: 'Operations' },
];

/** @param {number} n @returns {Issue[]} */
const seedIssues = (n) =>
  Array.from({ length: n }, (_, i) => ({
    id: `DQ-${i + 1}`,
    title: `Seed issue ${i + 1}`,
    status: i % 3 === 0 ? 'done' : 'open',
    teamId: TEAMS[i % TEAMS.length].id,
    version: 1,
  }));

export function createState() {
  return {
    teams: TEAMS,
    issues: seedIssues(12),
    cycles: /** @type {any[]} */ (seedCycles()),
    versions: /** @type {any[]} */ (seedVersions()),
    customers: /** @type {any[]} */ (seedCustomers()),
    fields: /** @type {any[]} */ (seedFields()),
    fieldDraft: 2,
    workflow: /** @type {any} */ (seedWorkflow()),
    visibility0: seedVisibility(),
    visibility: /** @type {Map<string, object[]>} */ (new Map()),
    idempotent: /** @type {Map<string, { status: number, body: unknown }>} */ (new Map()),
    prefs: createPrefsState({ locked: ['density'] }),
    tokens: /** @type {Set<string>} */ (new Set()),
    issued: 0,
    telemetry: { batches: 0, events: /** @type {object[]} */ ([]) },
    counters: { requests: 0, refreshes: 0, sessions: 0 },
    knobs: {
      latencyMs: 0,
      /** @type {{ status: number, code: string, count: number } | null} */
      failNext: null,
    },
  };
}

/** @typedef {ReturnType<typeof createState>} MockState */

/** Issues a new access token and makes it the only valid one. @param {MockState} s */
export function issueToken(s) {
  s.issued += 1;
  const token = `mock-token-${s.issued}`;
  s.tokens = new Set([token]);
  return token;
}

/** @param {Map<string, MockState>} scopes @param {string} scope */
export function stateFor(scopes, scope) {
  let s = scopes.get(scope);
  if (!s) scopes.set(scope, (s = createState()));
  return s;
}
