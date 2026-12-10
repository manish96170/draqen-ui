import { describe, expect, it } from 'vitest';
import { dbName, queueDbName } from './names.js';

describe('database names (RULE-1)', () => {
  it('builds the main, generation and queue names', () => {
    expect(dbName('ws1', 'u1')).toBe('draqen:ws1:u1:g1');
    expect(dbName('ws1', 'u1', 3)).toBe('draqen:ws1:u1:g3');
    expect(queueDbName('ws1', 'u1')).toBe('draqen:ws1:u1:q');
  });

  it('keeps workspaces and users apart even when an id contains the separator', () => {
    expect(dbName('a:b', 'c')).not.toBe(dbName('a', 'b:c'));
    expect(dbName('a:b', 'c')).toBe('draqen:a%3Ab:c:g1');
  });

  it('rejects empty ids and bad generations', () => {
    expect(() => dbName('', 'u')).toThrow(TypeError);
    expect(() => queueDbName('w', '')).toThrow(TypeError);
    expect(() => dbName('w', 'u', 0)).toThrow(RangeError);
  });
});
