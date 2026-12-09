import { describe, expect, it, vi } from 'vitest';
import { defineFeature } from './defineFeature.js';
import example from '../../features/_example/feature.js';
import { checkFeatures, createRegistry, injectReducer } from './registry.js';

const chunk = () => Promise.resolve({});
const reducer = () => 0;
/** @param {string} id @param {Record<string, any>} [extra] */
const feat = (id, extra = {}) => defineFeature({ id, ...extra });
/** @param {string} id @param {string} path */
const r = (id, path) => ({ id, path, chunk });
/** @param {string} id @param {string} route @param {string} [group] @param {number} [order] */
const nav = (id, route, group = 'main', order = 1) => ({
  id,
  labelKey: 'x.nav.item.label',
  route,
  order,
  group,
});
/** @param {string} id @param {string} chord @param {string} [scope] */
const sc = (id, chord, scope) => ({ id, chord, scope });

describe('checkFeatures: build-time conflicts', () => {
  /** @type {[string, any[], string][]} */
  const cases = [
    ['feature id', [feat('a'), feat('a')], 'duplicate feature id "a"'],
    [
      'route id',
      [feat('a', { routes: [r('x', '/a')] }), feat('b', { routes: [r('x', '/b')] })],
      'duplicate route id "x" (a, b)',
    ],
    [
      'route path',
      [feat('a', { routes: [r('x', '/p')] }), feat('b', { routes: [r('y', '/p')] })],
      'duplicate route path (case-insensitive) "/p"',
    ],
    [
      'route paths differing only by param name',
      [feat('a', { routes: [r('x', '/t/:id')] }), feat('b', { routes: [r('y', '/t/:key')] })],
      'ambiguous route paths "/t/:id" (a) and "/t/:key" (b)',
    ],
    [
      'navItem id',
      [
        feat('a', { routes: [r('x', '/a')], navItems: [nav('n', 'x')] }),
        feat('b', { navItems: [nav('n', 'x')] }),
      ],
      'duplicate navItem id "n"',
    ],
    ['navItem route', [feat('a', { navItems: [nav('n', 'missing')] })], 'unknown route "missing"'],
    [
      'command id',
      [
        feat('a', { commands: [{ id: 'c', labelKey: 'a.cmd.open.label', run: reducer }] }),
        feat('b', { commands: [{ id: 'c', labelKey: 'a.cmd.open.label', run: reducer }] }),
      ],
      'duplicate command id "c"',
    ],
    [
      'shortcut chord',
      [feat('a', { shortcuts: [sc('s1', 'G I')] }), feat('b', { shortcuts: [sc('s2', 'g  i')] })],
      'shortcut chord conflict',
    ],
    [
      'shortcut chord prefix',
      [feat('a', { shortcuts: [sc('s1', 'G')] }), feat('b', { shortcuts: [sc('s2', 'G I')] })],
      'shortcut chord conflict',
    ],
    [
      'shortcut vs global scope',
      [
        feat('a', { shortcuts: [sc('s1', 'X')] }),
        feat('b', { shortcuts: [sc('s2', 'X', 'board')] }),
      ],
      'shortcut chord conflict',
    ],
    [
      'state prefix a1 vs a-1',
      [feat('a1'), feat('a-1')],
      'duplicate reducer state prefix "a1" (a1, a-1)',
    ],
    ['state prefix _x vs x', [feat('_x'), feat('x')], 'duplicate reducer state prefix "x" (_x, x)'],
    [
      'i18n namespace',
      [feat('a', { i18n: ['kb'] }), feat('b', { i18n: ['kb'] })],
      'duplicate i18n namespace "kb" (a, b)',
    ],
    [
      'route path differing only in case',
      [feat('a', { routes: [r('x', '/Q')] }), feat('b', { routes: [r('y', '/q')] })],
      'duplicate route path (case-insensitive) "/q"',
    ],
    [
      'ambiguous paths differing in case',
      [feat('a', { routes: [r('x', '/T/:id')] }), feat('b', { routes: [r('y', '/t/:key')] })],
      'ambiguous route paths',
    ],
    [
      'reducer key ambiguity',
      [
        feat('issue', { reducers: { issueListUi: reducer } }),
        feat('issue-list', { reducers: { issueListUi: reducer } }),
      ],
      'duplicate reducer state key "issueListUi"',
    ],
  ];
  it.each(cases)('%s', (_n, list, message) => {
    expect(checkFeatures(list).join('\n')).toContain(message);
    expect(() => createRegistry(list)).toThrow(message);
  });

  it('reports a key that matches a longer sibling prefix', () => {
    const list = [feat('issue', { reducers: { issueListUi: reducer } }), feat('issue-list')];
    expect(checkFeatures(list).join()).toContain('ambiguous');
  });

  it('allows same chord in disjoint scopes and static-over-param paths', () => {
    const list = [
      feat('a', { shortcuts: [sc('s1', 'X', 'board')], routes: [r('x', '/t/new')] }),
      feat('b', { shortcuts: [sc('s2', 'X', 'list')], routes: [r('y', '/t/:id')] }),
    ];
    expect(checkFeatures(list)).toEqual([]);
  });
});

describe('createRegistry', () => {
  const list = [
    feat('b', {
      routes: [r('b.home', '/b')],
      navItems: [nav('b.z', 'b.home', 'main', 2), nav('b.a', 'b.home', 'admin', 9)],
    }),
    feat('a', {
      routes: [r('a.home', '/a')],
      navItems: [nav('a.n2', 'a.home', 'main', 2), nav('a.n1', 'a.home', 'main', 1)],
      i18n: ['zeta', 'alpha'],
    }),
  ];

  it('sorts navItems by group, then order, then id', () => {
    expect(createRegistry(list).navItems.map((n) => n.id)).toEqual(['b.a', 'a.n1', 'a.n2', 'b.z']);
  });

  it('is independent of input order and merges views with the owner id', () => {
    const [x, y] = [createRegistry(list), createRegistry([...list].reverse())];
    expect(x.navItems).toEqual(y.navItems);
    expect(x.features.map((f) => f.id)).toEqual(['a', 'b']);
    expect(x.routes.map((q) => [q.id, q.featureId])).toEqual([
      ['a.home', 'a'],
      ['b.home', 'b'],
    ]);
    expect(x.i18n).toEqual(['alpha', 'zeta']);
    expect(Object.isFrozen(x.navItems)).toBe(true);
  });
});

describe('injectReducer', () => {
  const store = () => ({ injectReducer: vi.fn() });

  it('mounts a key the feature owns, once', () => {
    const s = store();
    injectReducer(s, 'issueListUi', reducer, 'issue-list');
    injectReducer(s, 'issueListUi', reducer, 'issue-list');
    expect(s.injectReducer).toHaveBeenCalledTimes(1);
  });

  it('refuses keys the feature does not own', () => {
    const s = store();
    expect(() => injectReducer(s, 'session', reducer, 'issue-list')).toThrow(
      'cannot own state key "session"',
    );
    expect(s.injectReducer).not.toHaveBeenCalled();
  });

  it('refuses a different reducer under a mounted key', () => {
    const s = store();
    injectReducer(s, 'aUi', reducer, 'a');
    expect(() => injectReducer(s, 'aUi', () => 1, 'a')).toThrow('already mounted');
  });

  it('mountReducers mounts every declared reducer of one feature', () => {
    const s = store();
    const reg = createRegistry([
      feat('a', { reducers: { aOne: reducer, aTwo: reducer } }),
      feat('b'),
    ]);
    reg.mountReducers(s, 'a');
    expect(s.injectReducer.mock.calls.map((c) => c[0])).toEqual(['aOne', 'aTwo']);
    expect(() => reg.mountReducers(s, 'nope')).toThrow('unknown feature');
  });
});

describe('the _example feature', () => {
  it('forms a valid registry and mounts its reducer', () => {
    const reg = createRegistry([example]);
    expect(reg.routes.map((q) => q.path)).toEqual([
      '/_example',
      '/_example/admin',
      '/_example/crash/now',
      '/_example/:itemId',
    ]);
    expect(reg.navItems[0]).toMatchObject({ id: 'example.nav', featureId: '_example' });
    const s = { injectReducer: vi.fn() };
    reg.mountReducers(s, '_example');
    expect(s.injectReducer.mock.calls[0][0]).toBe('exampleCounter');
    expect(s.injectReducer.mock.calls[0][1](1, { type: 'example/increment' })).toBe(2);
  });
});
