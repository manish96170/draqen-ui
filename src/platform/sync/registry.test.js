import { describe, expect, it } from 'vitest';
import { defineEntity } from './adapter.js';
import { coreAdapters } from './adapters/core/index.js';
import { createCoreRegistry, createRegistry } from './registry.js';

/** @param {string} type @param {Record<string, any>} [extra] */
const make = (type, extra = {}) =>
  defineEntity({
    type,
    slice: `${type.toLowerCase()}s`,
    store: `e_${type}`,
    tier: 'full',
    shapeVersion: 1,
    idOf: (r) => r.id,
    normalize: (r) => r,
    ...extra,
  });

describe('defineEntity', () => {
  it('fills defaults, normalises index shorthand and freezes the result', () => {
    const e = make('Thing', { indexes: { a: 'a', b: { key: 'b', ordered: true } } });
    expect(e.versioned).toBe(false);
    expect(e.indexes.a).toEqual({ key: 'a', multi: false, ordered: false });
    expect(e.indexes.b.ordered).toBe(true);
    expect(Object.isFrozen(e)).toBe(true);
    expect(Object.isFrozen(e.indexes)).toBe(true);
  });

  it.each([
    ['type', { type: 'thing', store: 'e_thing' }],
    ['store', { store: 'wrong' }],
    ['tier', { tier: 'huge' }],
    ['shapeVersion', { shapeVersion: 0 }],
    ['idOf', { idOf: undefined }],
    ['index', { indexes: { a: { key: '' } } }],
  ])('rejects a bad %s', (_, extra) => {
    expect(() => make('Thing', extra)).toThrow(TypeError);
  });
});

describe('registry', () => {
  it('registers the metadata set and Notification, no other entity', () => {
    const r = createCoreRegistry();
    expect(r.list()).toHaveLength(coreAdapters.length);
    expect(r.has('Notification')).toBe(true);
    expect(r.has('Team')).toBe(true);
    for (const t of ['Comment', 'Document', 'KbArticle', 'Customer', 'Rule', 'Webhook', 'Job'])
      expect(r.has(t), t).toBe(false);
  });

  it('resolves registered entities to the engine and unknown ones to server-first', () => {
    const r = createCoreRegistry();
    expect(r.resolve('Team')).toEqual({ mode: 'engine', adapter: r.get('Team') });
    expect(r.resolve('Comment')).toEqual({ mode: 'server-first', adapter: null });
    expect(r.isServerFirst('Nope')).toBe(true);
    expect(r.isServerFirst('Notification')).toBe(false);
  });

  it('treats an on-demand adapter as server-first', () => {
    const r = createRegistry([make('Comment', { tier: 'ondemand' })]);
    expect(r.get('Comment')).toBeDefined();
    expect(r.isServerFirst('Comment')).toBe(true);
  });

  it('throws on a duplicate type, store or slice', () => {
    const r = createRegistry([make('Thing')]);
    expect(() => r.register(make('Thing'))).toThrow(/already registered/);
    expect(() => r.register(make('Other', { slice: 'things' }))).toThrow(/reuses/);
    expect(() => createCoreRegistry().register(coreAdapters[0])).toThrow(/already registered/);
  });

  it('accepts later adapters until closed, then refuses', () => {
    const r = createCoreRegistry();
    r.register(make('Dashboard'));
    expect(r.has('Dashboard')).toBe(true);
    expect(r.close().closed).toBe(true);
    expect(() => r.register(make('Later'))).toThrow(/closed/);
    expect(r.has('Later')).toBe(false);
    expect(r.has('Dashboard')).toBe(true);
  });
});
