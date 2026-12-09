import { describe, expect, it, vi } from 'vitest';
import { fuzzyScore } from './fuzzy.js';
import { queryCommands } from './query.js';
import { createCommandRegistry } from './registry.js';
import { bindCommandShortcuts, featureCommandSource, navigationSource } from './sources.js';

const ctx = (/** @type {Record<string, unknown>} */ extra = {}) =>
  /** @type {any} */ ({
    t: (/** @type {string} */ k) => k,
    can: () => true,
    entitled: () => true,
    ...extra,
  });
const cmd = (/** @type {string} */ id, /** @type {Record<string, unknown>} */ extra = {}) => ({
  id,
  title: id,
  perform: () => {},
  ...extra,
});

describe('fuzzyScore', () => {
  it('matches subsequences and rejects the rest', () => {
    expect(fuzzyScore('gi', 'Go to inbox')).toBeGreaterThan(0);
    expect(fuzzyScore('xyz', 'Go to inbox')).toBe(-1);
    expect(fuzzyScore('', 'anything')).toBeGreaterThan(0);
  });
  it('ranks word starts, prefixes and exact matches higher', () => {
    expect(fuzzyScore('inb', 'Inbox')).toBeGreaterThan(fuzzyScore('inb', 'Cabinet box'));
    expect(fuzzyScore('go', 'Go home')).toBeGreaterThan(fuzzyScore('go', 'Algo ok'));
    expect(fuzzyScore('inbox', 'Inbox')).toBeGreaterThan(fuzzyScore('inbox', 'Inbox settings'));
  });
  it('prefers word starts and camelCase boundaries', () => {
    expect(fuzzyScore('ts', 'Toggle sidebar')).toBeGreaterThan(fuzzyScore('ts', 'Settings'));
    expect(fuzzyScore('ts', 'toggleSidebar')).toBeGreaterThan(fuzzyScore('ts', 'tests'));
  });
  it('ignores case, accents and spaces in the query', () => {
    expect(fuzzyScore('CAFE', 'Caf\u00e9 menu')).toBeGreaterThan(0);
    expect(fuzzyScore('go in', 'Go to inbox')).toBeGreaterThan(0);
  });
  it('scores 5 000 items in well under 50 ms', () => {
    const items = Array.from({ length: 5000 }, (_, i) => `Open issue number ${i} in project`);
    const t0 = performance.now();
    for (const s of items) fuzzyScore('oipr', s);
    expect(performance.now() - t0).toBeLessThan(50);
  });
});

describe('command registry', () => {
  it('ranks commands for a query and drops non-matches', () => {
    const reg = createCommandRegistry();
    reg.register({
      id: 's',
      items: () => [cmd('Go to inbox'), cmd('Open settings'), cmd('Toggle theme')],
    });
    const { items, later } = queryCommands(reg, 'inb', ctx());
    expect(later).toBeNull();
    expect(items.map((i) => i.id)).toEqual(['Go to inbox']);
    expect(queryCommands(reg, '', ctx()).items).toHaveLength(3);
  });
  it('matches keywords below the title', () => {
    const reg = createCommandRegistry();
    reg.register({
      id: 's',
      items: () => [cmd('Appearance', { keywords: ['dark mode'] }), cmd('Dark corner')],
    });
    expect(queryCommands(reg, 'dark', ctx()).items.map((i) => i.id)).toEqual([
      'Dark corner',
      'Appearance',
    ]);
  });
  it('filters by permission atom, entitlement and when()', () => {
    const reg = createCommandRegistry();
    reg.register({
      id: 's',
      items: () => [
        cmd('open'),
        cmd('admin', { atom: 'admin.access' }),
        cmd('paid', { entitlement: 'sla' }),
        cmd('hidden', { when: () => false }),
      ],
    });
    const none = ctx({ can: () => false, entitled: () => false });
    expect(queryCommands(reg, '', none).items.map((i) => i.id)).toEqual(['open']);
    expect(
      queryCommands(reg, '', ctx())
        .items.map((i) => i.id)
        .sort(),
    ).toEqual(['admin', 'open', 'paid']);
  });
  it('prefix modes scope the query to one source', () => {
    const reg = createCommandRegistry();
    reg.register({ id: 'cmds', items: () => [cmd('Create issue')] });
    reg.register({
      id: 'issues',
      prefix: 'i',
      items: (q) => [cmd(`DQ-1 ${q}`, { title: 'DQ-1 fix login' })],
    });
    expect(queryCommands(reg, 'i login', ctx()).items.map((i) => i.id)).toEqual(['DQ-1 login']);
    expect(queryCommands(reg, 'i ', ctx()).items.map((i) => i.id)).toEqual(['DQ-1 ']);
    expect(queryCommands(reg, 'create', ctx()).items.map((i) => i.id)).toEqual(['Create issue']);
  });
  it('merges asynchronous sources into `later` and keeps quick results first', async () => {
    const reg = createCommandRegistry();
    reg.register({ id: 'quick', items: () => [cmd('Open issue list')] });
    reg.register({ id: 'slow', items: async () => [cmd('Open issue DQ-9')] });
    const { items, later } = queryCommands(reg, 'open', ctx());
    expect(items.map((i) => i.id)).toEqual(['Open issue list']);
    expect((await later)?.map((i) => i.id).sort()).toEqual(['Open issue DQ-9', 'Open issue list']);
  });
  it('source priority orders equal matches', () => {
    const reg = createCommandRegistry();
    reg.register({ id: 'low', priority: 1, items: () => [cmd('Alpha', { title: 'Same' })] });
    reg.register({ id: 'high', priority: 500, items: () => [cmd('Beta', { title: 'Same' })] });
    expect(queryCommands(reg, '', ctx()).items.map((i) => i.id)).toEqual(['Beta', 'Alpha']);
  });
  it('rejects duplicate ids, duplicate prefixes and bad prefixes; unregister works', () => {
    const reg = createCommandRegistry();
    const off = reg.register({ id: 'a', prefix: 'i', items: () => [] });
    expect(() => reg.register({ id: 'a', items: () => [] })).toThrow(/duplicate/);
    expect(() => reg.register({ id: 'b', prefix: 'i', items: () => [] })).toThrow(/prefix/);
    expect(() => reg.register({ id: 'c', prefix: 'ab', items: () => [] })).toThrow(/one character/);
    expect(() => reg.register(/** @type {any} */ ({ id: 'd' }))).toThrow(/invalid/);
    off();
    expect(reg.sources()).toEqual([]);
  });
});

const view = {
  commands: [
    { id: 'example.open', labelKey: 'example.command.open.label', run: vi.fn(), atom: 'x.y' },
  ],
  shortcuts: [{ id: 'example.open' }],
  navItems: [
    { id: 'n.home', labelKey: 'example.nav.home.label', route: 'r.home' },
    { id: 'n.item', labelKey: 'example.nav.item.label', route: 'r.item' },
  ],
  routes: [
    { id: 'r.home', path: '/home' },
    { id: 'r.item', path: '/item/:id' },
  ],
};

describe('built-in sources', () => {
  it('feature commands carry their shortcut and run on perform', () => {
    const [c] = /** @type {any[]} */ (featureCommandSource(() => view).items('', ctx()));
    expect(c).toMatchObject({
      id: 'example.open',
      title: 'example.command.open.label',
      shortcut: 'example.open',
      atom: 'x.y',
    });
    const close = vi.fn();
    c.perform(ctx(), { close });
    expect(close).toHaveBeenCalled();
    expect(view.commands[0].run).toHaveBeenCalled();
  });
  it('navigation lists routes without parameters and navigates', () => {
    const navigate = vi.fn();
    const items = /** @type {any[]} */ (navigationSource(() => view, navigate).items('', ctx()));
    expect(items.map((i) => i.id)).toEqual(['nav.n.home']);
    items[0].perform(ctx(), { close: vi.fn() });
    expect(navigate).toHaveBeenCalledWith('/home');
  });
  it('a shortcut with the id of a command runs it, unless the permission is missing', () => {
    const handlers = new Map();
    const keymap = {
      bind: (/** @type {string} */ id, /** @type {Function} */ fn) => (
        handlers.set(id, fn),
        () => handlers.delete(id)
      ),
    };
    view.commands[0].run.mockClear();
    const off = bindCommandShortcuts(
      keymap,
      () => view,
      () => ctx({ can: () => false }),
    );
    expect(handlers.get('example.open')()).toBe(false);
    expect(view.commands[0].run).not.toHaveBeenCalled();
    off();
    bindCommandShortcuts(
      keymap,
      () => view,
      () => ctx(),
    );
    expect(handlers.get('example.open')()).toBe(true);
    expect(view.commands[0].run).toHaveBeenCalledTimes(1);
  });
});
