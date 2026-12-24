import { describe, expect, it } from 'vitest';
import { ENTITY_TYPES } from '../../../store/index.js';
import { ENTITY_STORES } from '../../engine/schema.js';
import { coreAdapters } from './index.js';

/** One fixture per adapter: raw API row, the id and the row that must be stored. */
/** @type {Record<string, { raw: any, id: string, row: any, search?: string, fields?: Record<string, any> }>} */
const FIXTURES = {
  Team: {
    raw: { id: 't1', key: 'ENG', name: 'Engineering', secret: 'x', _heavy: [1] },
    id: 't1',
    row: { id: 't1', key: 'ENG', name: 'Engineering' },
    search: 'ENG Engineering',
  },
  Member: {
    raw: { id: 'u1', name: 'Priya N', email: 'p@example.com', bio: 'long' },
    id: 'u1',
    row: { id: 'u1', name: 'Priya N', email: 'p@example.com' },
    search: 'Priya N p@example.com',
    fields: { email: 'p@example.com' },
  },
  Group: {
    raw: { id: 'g1', name: 'Leads', member_count: 8, members: ['u1'] },
    id: 'g1',
    row: { id: 'g1', name: 'Leads', member_count: 8 },
    search: 'Leads',
  },
  Status: {
    raw: { id: 's3', team_id: 't1', name: 'In Progress', category: 'started', position: 2, x: 1 },
    id: 's3',
    row: { id: 's3', team_id: 't1', name: 'In Progress', category: 'started', position: 2 },
    search: 'In Progress',
    fields: { 'state.type': 'started' },
  },
  Workflow: {
    raw: { id: 'w1', team_id: 't1', transitions: [['s2', 's3']], note: 'n' },
    id: 'w1',
    row: { id: 'w1', team_id: 't1', transitions: [['s2', 's3']] },
  },
  IssueType: {
    raw: { id: 'it1', name: 'Bug', icon: 'bug' },
    id: 'it1',
    row: { id: 'it1', name: 'Bug', icon: 'bug' },
    search: 'Bug',
  },
  Label: {
    raw: { id: 'l1', team_id: null, name: 'regression', color: '#dc2626' },
    id: 'l1',
    row: { id: 'l1', team_id: null, name: 'regression', color: '#dc2626' },
    search: 'regression',
  },
  Component: {
    raw: { id: 'c1', team_id: 't1', name: 'Board' },
    id: 'c1',
    row: { id: 'c1', team_id: 't1', name: 'Board' },
    search: 'Board',
  },
  Project: {
    raw: { id: 'p1', name: 'Launch', status: 'active', lead_id: 'u1', description: 'long' },
    id: 'p1',
    row: { id: 'p1', name: 'Launch', status: 'active', lead_id: 'u1' },
    search: 'Launch',
  },
  Milestone: {
    raw: { id: 'm1', project_id: 'p1', name: 'Beta', target_date: '2026-12-15' },
    id: 'm1',
    row: { id: 'm1', project_id: 'p1', name: 'Beta', target_date: '2026-12-15' },
    search: 'Beta',
  },
  Cycle: {
    raw: { id: 'cy1', team_id: 't1', number: 14, starts_at: '2026-11-16', ends_at: '2026-11-29' },
    id: 'cy1',
    row: { id: 'cy1', team_id: 't1', number: 14, starts_at: '2026-11-16', ends_at: '2026-11-29' },
    search: '14',
  },
  Release: {
    raw: { id: 'r1', name: '2026.12', state: 'planned' },
    id: 'r1',
    row: { id: 'r1', name: '2026.12', state: 'planned' },
    search: '2026.12',
  },
  View: {
    raw: { id: 'v1', name: 'My open bugs', filter: { and: [] }, owner_id: 'u1' },
    id: 'v1',
    row: { id: 'v1', name: 'My open bugs', filter: { and: [] }, owner_id: 'u1' },
    search: 'My open bugs',
  },
  Favorite: {
    raw: { id: 'f1', target_type: 'Project', target_id: 'p1', sort_key: 'a0' },
    id: 'f1',
    row: { id: 'f1', target_type: 'Project', target_id: 'p1', sort_key: 'a0' },
  },
  CustomFieldDef: {
    raw: { id: 'cf1', key: 'impact', name: 'Customer impact', type: 'number' },
    id: 'cf1',
    row: { id: 'cf1', key: 'impact', name: 'Customer impact', type: 'number' },
    search: 'impact Customer impact',
  },
  FieldConfig: {
    raw: { id: 'fc1', team_id: 't1', required: ['priority'], hidden: [] },
    id: 'fc1',
    row: { id: 'fc1', team_id: 't1', required: ['priority'], hidden: [] },
  },
  Terminology: {
    raw: { id: 'term', issue: 'Ticket', project: 'Initiative' },
    id: 'term',
    row: { id: 'term', issue: 'Ticket', project: 'Initiative' },
  },
  Branding: {
    raw: { id: 'brand', app_name: 'Acme Tracker', accent: '#2563eb', css: 'x' },
    id: 'brand',
    row: { id: 'brand', app_name: 'Acme Tracker', accent: '#2563eb' },
  },
  Setting: {
    raw: { key: 'sync.max_issues', value: 50000, locked: false, doc: 'x' },
    id: 'sync.max_issues',
    row: { id: 'sync.max_issues', key: 'sync.max_issues', value: 50000, locked: false },
  },
  Prefs: {
    raw: {
      values: { theme: 'dark' },
      effective: { theme: 'dark', density: 'compact' },
      sources: { theme: 'user' },
      locked: ['density'],
      version: 12,
      extra: 1,
    },
    id: 'me',
    row: {
      id: 'me',
      values: { theme: 'dark' },
      effective: { theme: 'dark', density: 'compact' },
      sources: { theme: 'user' },
      locked: ['density'],
      version: 12,
    },
  },
  Notification: {
    raw: {
      id: 'n1',
      type: 'mention',
      issue_id: 'i1',
      read: false,
      excerpt: 'Hi there',
      body: 'big',
    },
    id: 'n1',
    row: { id: 'n1', type: 'mention', issue_id: 'i1', read: false, excerpt: 'Hi there' },
    search: 'Hi there',
    fields: { unread: true },
  },
};

describe('core adapters', () => {
  it('cover the metadata set and Notification, and have one fixture each', () => {
    expect(coreAdapters.map((a) => a.type).sort()).toEqual(Object.keys(FIXTURES).sort());
  });

  it('keep store and slice in line with the schema and the Redux slices', () => {
    const stores = new Set(/** @type {string[]} */ (Object.values(ENTITY_STORES)));
    for (const a of coreAdapters) {
      expect(stores.has(a.store), a.type).toBe(true);
      expect(/** @type {Record<string, string>} */ (ENTITY_STORES)[a.slice], a.type).toBe(a.store);
      expect(ENTITY_TYPES, a.type).toContain(a.slice);
      expect(a.tier).toBe('full');
      expect(a.shapeVersion).toBeGreaterThanOrEqual(1);
    }
    expect(stores.size).toBe(coreAdapters.length);
  });

  describe.each(Object.entries(FIXTURES))('%s', (type, fx) => {
    const a = /** @type {any} */ (coreAdapters.find((x) => x.type === type));
    it('has an id, drops heavy fields and keeps the row stable', () => {
      expect(a.idOf(fx.raw)).toBe(fx.id);
      expect(a.normalize(fx.raw)).toEqual(fx.row);
      expect(a.normalize(a.normalize(fx.raw))).toEqual(fx.row);
    });
    it('declares indexes on stored fields only', () => {
      const row = a.normalize(fx.raw);
      for (const [name, spec] of Object.entries(a.indexes)) {
        expect(typeof spec.key, name).toBe('string');
        const probe = a.normalize({ ...fx.raw, [spec.key]: 'x' });
        expect(Object.keys(probe), `${type} index ${name}`).toContain(spec.key);
      }
      if (fx.search !== undefined) expect(a.search(row)).toBe(fx.search);
      else expect(a.search).toBeUndefined();
      for (const [name, value] of Object.entries(fx.fields ?? {}))
        expect(a.fields[name](row, {}), name).toEqual(value);
    });
  });

  it('indexes the notification fields the inbox queries', () => {
    const n = /** @type {any} */ (coreAdapters.find((x) => x.type === 'Notification'));
    expect(n.indexes.created_at).toEqual({ key: 'created_at', multi: false, ordered: true });
    expect(n.fields.unread({ id: 'n', read: true }, {})).toBe(false);
  });

  it('indexes multi-valued project teams as multi', () => {
    const p = /** @type {any} */ (coreAdapters.find((x) => x.type === 'Project'));
    expect(p.indexes.team_ids.multi).toBe(true);
  });
});
