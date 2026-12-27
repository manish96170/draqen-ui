import { describe, expect, it } from 'vitest';
import { defineFeature, ownsKey, statePrefix, validateFeature } from './defineFeature.js';
import example from '../../features/_example/feature.js';

const chunk = () => Promise.resolve({});
const route = { id: 'a.home', path: '/a', chunk };
const nav = { id: 'a.nav', labelKey: 'a.nav.home.label', route: 'a.home', order: 1, group: 'main' };
const base = { id: 'a' };

describe('defineFeature', () => {
  it('returns a frozen manifest with every field present', () => {
    const f = defineFeature({ ...base, routes: [route], navItems: [nav] });
    expect(Object.isFrozen(f)).toBe(true);
    expect(Object.isFrozen(f.routes)).toBe(true);
    expect(Object.isFrozen(f.routes[0])).toBe(true);
    expect(f).toMatchObject({ dev: false, commands: [], shortcuts: [], i18n: [], api: null });
    expect(() => f.routes.push(route)).toThrow();
  });

  it('is idempotent on its own output', () => {
    const f = defineFeature({ ...base, routes: [route] });
    expect(defineFeature(f)).toEqual(f);
  });

  it('accepts the example feature', () => {
    expect(example.id).toBe('_example');
    expect(example.dev).toBe(true);
  });

  it('accepts optional settings groups and rejects unknown groups', () => {
    const page = { id: 'a.p', route: 'a.home', titleKey: 'a.page.title' };
    expect(
      defineFeature({ ...base, settingsPages: [page] }).settingsPages[0].group,
    ).toBeUndefined();
    expect(
      defineFeature({ ...base, settingsPages: [{ ...page, group: 'issues' }] }).settingsPages[0]
        .group,
    ).toBe('issues');
    expect(() =>
      defineFeature({ ...base, settingsPages: [{ ...page, group: 'unknown' }] }),
    ).toThrow('settingsPages[0].group');
  });

  /** @type {[string, any, string][]} */
  const bad = [
    ['not an object', null, 'must be an object'],
    ['missing id', {}, 'id must be kebab-case'],
    ['upper-case id', { id: 'Issue' }, 'id must be kebab-case'],
    ['unknown key', { ...base, widgets: [] }, 'unknown key "widgets"'],
    ['routes not an array', { ...base, routes: {} }, 'routes must be an array'],
    ['route without chunk', { ...base, routes: [{ id: 'a.x', path: '/a' }] }, 'routes[0].chunk'],
    ['route eager component', { ...base, routes: [{ ...route, chunk: {} }] }, 'routes[0].chunk'],
    ['route path without slash', { ...base, routes: [{ ...route, path: 'a' }] }, 'routes[0].path'],
    ['splat not last', { ...base, routes: [{ ...route, path: '/a/*/b' }] }, 'routes[0].path'],
    ['route unknown key', { ...base, routes: [{ ...route, color: 1 }] }, 'unknown key "color"'],
    ['route bad layout', { ...base, routes: [{ ...route, layout: 'x' }] }, 'routes[0].layout'],
    ['nav without order', { ...base, navItems: [{ ...nav, order: 'x' }] }, 'navItems[0].order'],
    [
      'nav bad label key',
      { ...base, navItems: [{ ...nav, labelKey: 'Nav' }] },
      'navItems[0].labelKey',
    ],
    [
      'command without run',
      { ...base, commands: [{ id: 'a.c', labelKey: 'a.cmd.open.label' }] },
      'commands[0].run',
    ],
    ['shortcut without chord', { ...base, shortcuts: [{ id: 'a.s' }] }, 'shortcuts[0].chord'],
    ['bad i18n namespace', { ...base, i18n: ['Bad Ns'] }, 'i18n is invalid'],
    [
      'reducer not a function',
      { ...base, reducers: { aList: 1 } },
      'reducers.aList must be a function',
    ],
    [
      'reducer key without prefix',
      { ...base, reducers: { other: () => 0 } },
      'must start with "a"',
    ],
    [
      'reducer key lower-case continuation',
      { ...base, reducers: { abc: () => 0 } },
      'must start with "a"',
    ],
    ['api not a function', { ...base, api: 'x' }, 'api is invalid'],
    [
      'settings page without title',
      { ...base, settingsPages: [{ id: 'a.p', route: 'a.home' }] },
      'settingsPages[0].titleKey',
    ],
  ];
  it.each(bad)('rejects: %s', (_name, def, message) => {
    const errors = validateFeature(def);
    expect(errors.join('\n')).toContain(message);
    expect(() => defineFeature(def)).toThrow(message);
  });

  it('lets the shell claim "/"', () => {
    const f = defineFeature({
      id: 'shell-home',
      owner: 'shell',
      routes: [{ ...route, path: '/' }],
    });
    expect(f.owner).toBe('shell');
  });

  it('reports every problem at once', () => {
    expect(validateFeature({ id: 'X', zzz: 1, routes: {} }).length).toBe(3);
  });
});

describe('reducer key ownership', () => {
  it('derives the camelCase prefix from the id', () => {
    expect(statePrefix('issue-list')).toBe('issueList');
    expect(statePrefix('_example')).toBe('example');
  });
  it.each([
    ['issue-list', 'issueList', true],
    ['issue-list', 'issueListUi', true],
    ['issue-list', 'issueList2', true],
    ['issue-list', 'issueListings', false],
    ['issue-list', 'issue', false],
    ['issue-list', 'session', false],
  ])('%s owns %s: %s', (id, key, ok) => expect(ownsKey(id, key)).toBe(ok));
});
