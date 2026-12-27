import { describe, expect, it } from 'vitest';
import { resolveSettingsNav } from './model.js';
import { sectionsFor } from '../prefs-ui/page/sections.js';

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
  it.each(['read.more', 2, null, {}, ['read', 2], ['read', ...Array(1)], { includes: () => true }])(
    'fails closed for malformed permissions %j',
    (permissions) => {
      const page = { id: 'x', path: '/x', label: 'X', atom: 'read' };
      const session = { memberType: 'internal', permissions };
      expect(ids(resolveSettingsNav({ pages: [page], session }))).toEqual([]);
    },
  );
  it.each([null, 0, {}, ['read'], ''])('hides malformed page atoms %j', (atom) => {
    const page = { id: 'x', path: '/x', label: 'X', atom };
    const session = { memberType: 'internal', permissions: ['read'] };
    expect(ids(resolveSettingsNav({ pages: [page], session }))).toEqual([]);
  });
  it.each([null, 0, {}, ['read'], ''])('hides malformed route atoms %j', (routeAtom) => {
    const page = { id: 'x', path: '/x', label: 'X', atom: 'read', routeAtom };
    const session = { memberType: 'internal', permissions: ['read'] };
    expect(ids(resolveSettingsNav({ pages: [page], session }))).toEqual([]);
  });
  it.each(['internal-extra', 1, {}, ['internal', null]])(
    'hides malformed member lists %j',
    (memberTypes) => {
      const page = { id: 'x', path: '/x', label: 'X', memberTypes };
      expect(ids(resolveSettingsNav({ pages: [page], memberType: 'internal' }))).toEqual([]);
    },
  );
  it.each(['__proto__', 'constructor'])('requires an exact permission for %s', (atom) => {
    const page = { id: 'x', path: '/x', label: 'X', atom };
    const session = { memberType: 'internal', permissions: [`prefix-${atom}`] };
    expect(ids(resolveSettingsNav({ pages: [page], session }))).toEqual([]);
    session.permissions = [atom];
    expect(ids(resolveSettingsNav({ pages: [page], session }))).toEqual(['x']);
  });
  it.each(['pro-more', 42, null, {}, ['pro', null]])(
    'locks malformed entitlements %j',
    (entitlements) => {
      const page = { id: 'x', path: '/x', label: 'X', entitlement: 'pro' };
      const session = { memberType: 'internal', entitlements };
      expect(resolveSettingsNav({ pages: [page], session })[0].entries[0].locked).toBe(true);
    },
  );
  it('requires both page and route atoms when they differ', () => {
    const page = {
      id: 'gated',
      label: 'Gated',
      path: '/gated',
      atom: 'page',
      routeAtom: 'route',
      requiresAtom: true,
    };
    const session = { memberType: 'internal', permissions: ['page'] };
    expect(ids(resolveSettingsNav({ pages: [page], session }))).toEqual([]);
    session.permissions.push('route');
    expect(ids(resolveSettingsNav({ pages: [page], session }))).toEqual(['gated']);
  });
  it('filters permissions, marks entitlements and places unclassified pages under Administration', () => {
    const groups = resolveSettingsNav({
      pages,
      session: { memberType: 'internal', permissions: [], entitlements: [] },
    });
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
  it.each([null, undefined, 'unknown', 'guest'])(
    'fails closed for member type %s',
    (memberType) => {
      expect(sectionsFor(memberType).map((s) => s.id)).toEqual([
        'appearance',
        'notifications',
        'translation',
        'accessibility',
      ]);
      expect(ids(resolveSettingsNav({ pages, memberType }))).toEqual([
        'preferences',
        'notifications',
      ]);
    },
  );
  it.each(['internal', 'member', 'admin', 'staff'])(
    'retains staff sections for %s',
    (memberType) => {
      expect(sectionsFor(memberType)).toHaveLength(8);
    },
  );
});
