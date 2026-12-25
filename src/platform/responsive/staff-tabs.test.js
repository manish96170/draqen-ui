import { describe, expect, it } from 'vitest';
import { isCurrent, staffTabs } from './staff-tabs.js';

const link = (/** @type {string} */ id, /** @type {string} */ to) => ({
  id,
  labelKey: `${id}.x.label`,
  routeId: id,
  to,
  featureId: id.split('.')[0],
});
/** @param {ReturnType<typeof link>[]} items */
const nav = (items) => ({
  groups: [{ group: 'personal', items }],
  settingsTo: null,
  namespaces: [],
});

describe('staffTabs', () => {
  it('takes destinations from the registry nav items', () => {
    const tabs = staffTabs(
      nav([link('inbox.list', '/notifications'), link('my-issues.list', '/mine')]),
    );
    expect(tabs.map((t) => [t.id, t.to])).toEqual([
      ['inbox', '/notifications'],
      ['my_issues', '/mine'],
      ['search', undefined],
      ['create', '/new'],
      ['menu', undefined],
    ]);
  });

  it('falls back to the documented route when no feature registered the destination', () => {
    const tabs = staffTabs(nav([]));
    expect(tabs.map((t) => t.to)).toEqual(['/inbox', '/my-issues', undefined, '/new', undefined]);
  });

  it('marks a page and its children as current, not a sibling with the same prefix', () => {
    expect(isCurrent('/inbox/1', '/inbox')).toBe(true);
    expect(isCurrent('/inbox', '/inbox')).toBe(true);
    expect(isCurrent('/inbox-old', '/inbox')).toBe(false);
    expect(isCurrent('/x', undefined)).toBe(false);
  });
});
