import { describe, expect, it, vi } from 'vitest';
import { queryCommands } from '../command/query.js';
import { createCommandRegistry } from '../command/registry.js';
import { activeContext, CONTEXT_PRIORITY, contextSource, pillOf } from './context.js';

const ctx = (/** @type {(a: string) => boolean} */ can = () => true) =>
  /** @type {any} */ ({ t: (/** @type {string} */ k) => k, can, entitled: () => true });
const cmd = (/** @type {string} */ id, /** @type {Record<string, unknown>} */ extra = {}) => ({
  id,
  title: id,
  perform: () => {},
  ...extra,
});
const ids = (/** @type {{ items: { id: string }[] }} */ r) => r.items.map((i) => i.id);

describe('command context registry', () => {
  it('rejects a context without a scope', () => {
    const registry = createCommandRegistry();
    expect(() => registry.registerContext(/** @type {any} */ ({}))).toThrow(
      /invalid command context/,
    );
  });

  it('picks the highest priority, then the newest, and falls back when one is removed', () => {
    const registry = createCommandRegistry();
    expect(activeContext(registry)).toBeNull();
    const offIssue = registry.registerContext({ scope: 'issue' });
    const offSelection = registry.registerContext({ scope: 'selection', priority: 1 });
    registry.registerContext({ scope: 'later' });
    expect(activeContext(registry)?.scope).toBe('selection');
    offSelection();
    expect(activeContext(registry)?.scope).toBe('later');
    offIssue();
    expect(registry.contexts().map((c) => c.scope)).toEqual(['later']);
  });

  it('notifies listeners on register and removal, and stops after unsubscribe', () => {
    const registry = createCommandRegistry();
    const fn = vi.fn();
    const stop = registry.onContextChange(fn);
    const off = registry.registerContext({ scope: 'issue' });
    off();
    off();
    expect(fn).toHaveBeenCalledTimes(2);
    stop();
    registry.registerContext({ scope: 'issue' });
    expect(fn).toHaveBeenCalledTimes(2);
  });
});

describe('pill and source', () => {
  it('defaults the pill to the number of targets and honours a feature key', () => {
    expect(pillOf({ scope: 's', targets: [1, 2] })).toEqual({
      labelKey: 'shell.command.context.items',
      params: { count: 2 },
    });
    const pill = { labelKey: 'issues.pill', params: { count: 5 } };
    expect(pillOf({ scope: 's', pill })).toBe(pill);
  });

  it('ranks contextual commands above other sources and hands them the targets', () => {
    const registry = createCommandRegistry();
    registry.register({ id: 'all', priority: 200, items: () => [cmd('global')] });
    const perform = vi.fn();
    registry.registerContext({
      scope: 'issue',
      targets: ['X-1'],
      commands: () => [cmd('own', { perform })],
    });
    const result = queryCommands(registry, '', ctx());
    expect(ids(result)).toEqual(['own', 'global']);
    expect(result.items[0].sourceId).toBe('context:issue');
    expect(result.items[0].section).toBe('actions');
    result.items[0].perform(ctx(), { close: () => {} });
    expect(perform.mock.calls[0][0].context).toEqual({ scope: 'issue', targets: ['X-1'] });
    expect(CONTEXT_PRIORITY).toBeGreaterThan(1e6);
  });

  it('filters contextual commands by atom and by `when`, with the context visible to `when`', () => {
    const registry = createCommandRegistry();
    registry.registerContext({
      scope: 'selection',
      targets: [1, 2],
      commands: () => [
        cmd('plain'),
        cmd('gated', { atom: 'issue.delete' }),
        cmd('many', { when: (/** @type {any} */ c) => c.context.targets.length > 1 }),
        cmd('single', { when: (/** @type {any} */ c) => c.context.targets.length === 1 }),
      ],
    });
    expect(
      ids(
        queryCommands(
          registry,
          '',
          ctx((a) => a !== 'issue.delete'),
        ),
      ).sort(),
    ).toEqual(['many', 'plain']);
    expect(ids(queryCommands(registry, '', ctx())).sort()).toEqual(['gated', 'many', 'plain']);
  });

  it('leaves prefix modes alone and fuzzy-filters contextual commands', () => {
    const registry = createCommandRegistry();
    registry.register({ id: 'issues', prefix: 'i', items: () => [cmd('issue-hit')] });
    registry.registerContext({ scope: 'issue', commands: () => [cmd('Assign to me')] });
    expect(ids(queryCommands(registry, 'i hit', ctx()))).toEqual(['issue-hit']);
    expect(ids(queryCommands(registry, 'assign', ctx()))).toEqual(['Assign to me']);
    expect(ids(queryCommands(registry, 'zzz', ctx()))).toEqual([]);
  });

  it('a context without commands contributes nothing', () => {
    expect(contextSource({ scope: 'empty' }).items('', ctx())).toEqual([]);
  });
});
