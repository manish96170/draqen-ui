import { describe, expect, it } from 'vitest';
import { resolveSettingsNav } from './model.js';

const pages = [
  { id: 'preferences', path: '/preferences', label: 'Preferences', group: 'personal' },
  {
    id: 'notifications',
    path: '/preferences/notifications',
    label: 'Notifications',
    group: 'personal',
  },
  { id: 'secret', path: '/secret', label: 'Secret', atom: 'admin' },
  { id: 'paid', path: '/paid', label: 'Paid', group: 'features', entitlement: 'pro' },
  { id: 'orphan', path: '/orphan', label: 'Orphan' },
  { id: 'future', path: '/future', label: 'Future', planned: true },
];
/** @param {ReturnType<typeof resolveSettingsNav>} groups */
const ids = (groups) => groups.flatMap((g) => g.entries.map((e) => e.id));

describe('resolveSettingsNav', () => {
  it('filters permissions, marks entitlements and places unclassified pages under Administration', () => {
    const groups = resolveSettingsNav({ pages, session: { permissions: [], entitlements: [] } });
    expect(ids(groups)).toEqual(['preferences', 'notifications', 'paid', 'orphan']);
    expect(groups.find((g) => g.id === 'features')?.entries[0].locked).toBe(true);
    expect(groups.find((g) => g.id === 'administration')?.entries[0].id).toBe('orphan');
  });
  it('shows only customer entries and filters translated labels', () => {
    const session = { permissions: ['admin'], entitlements: ['pro'] };
    expect(ids(resolveSettingsNav({ pages, session, memberType: 'customer' }))).toEqual([
      'preferences',
      'notifications',
    ]);
    expect(ids(resolveSettingsNav({ pages, session, query: 'PREF' }))).toEqual(['preferences']);
  });
});
