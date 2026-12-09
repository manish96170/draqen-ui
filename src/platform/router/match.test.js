import { describe, expect, it } from 'vitest';
import { compileRoutes, matchPath, parseTo } from './match.js';

const r = (/** @type {string} */ id, /** @type {string} */ path) => ({
  id,
  path,
  chunk: async () => ({ default: () => null }),
});
const table = compileRoutes([
  r('splat', '/files/*'),
  r('param', '/team/:teamKey/issues'),
  r('teamNew', '/team/new/issues'),
  r('root', '/'),
  r('item', '/issues/:key'),
  r('issuesNew', '/issues/new'),
  r('named', '/docs/*rest'),
]);
const id = (/** @type {string} */ p) => matchPath(table, p)?.route.id ?? null;

describe('matchPath specificity', () => {
  it('static beats param beats splat, whatever the declaration order', () => {
    expect(id('/issues/new')).toBe('issuesNew');
    expect(id('/issues/DQ-1')).toBe('item');
    expect(id('/team/new/issues')).toBe('teamNew');
    expect(id('/team/core/issues')).toBe('param');
    expect(id('/files/a/b/c')).toBe('splat');
    expect(id('/')).toBe('root');
  });

  it('is case-insensitive for static segments and keeps param case', () => {
    expect(id('/ISSUES/New')).toBe('issuesNew');
    expect(matchPath(table, '/Issues/DQ-1')?.params).toEqual({ key: 'DQ-1' });
  });

  it('captures decoded params and splats, named or not', () => {
    expect(matchPath(table, '/team/a%20b/issues')?.params).toEqual({ teamKey: 'a b' });
    expect(matchPath(table, '/files/x/y')?.params).toEqual({ '*': 'x/y' });
    expect(matchPath(table, '/files')?.params).toEqual({ '*': '' });
    expect(matchPath(table, '/docs/a/b')?.params).toEqual({ rest: 'a/b' });
  });

  it('does not match shorter, longer or malformed paths', () => {
    expect(id('/issues')).toBeNull();
    expect(id('/issues/a/b')).toBeNull();
    expect(id('/nope')).toBeNull();
    expect(id('/issues/%E0%A4%A')).toBeNull();
    expect(id('/files/%E0%A4%A')).toBeNull();
  });
});

describe('parseTo', () => {
  it('rejects paths over 2048 characters', () => {
    expect(parseTo('/' + 'a'.repeat(3000))).toBeNull();
  });

  it('splits path, query and hash and trims the trailing slash', () => {
    expect(parseTo('/a/b/?x=1#h')).toEqual({ path: '/a/b', search: '?x=1', hash: '#h' });
    expect(parseTo('/')).toEqual({ path: '/', search: '', hash: '' });
    expect(parseTo('/a?')).toMatchObject({ search: '' });
    expect(parseTo('/?peek=DQ-1')).toMatchObject({ path: '/', search: '?peek=DQ-1' });
  });

  it.each([
    'a/b',
    '',
    '//evil.example',
    '/\\evil',
    'https://x.example/a',
    'javascript:alert(1)',
    '/a\nb',
    null,
    42,
  ])('rejects %j (RULE-9)', (to) => {
    expect(parseTo(to)).toBeNull();
  });
});
