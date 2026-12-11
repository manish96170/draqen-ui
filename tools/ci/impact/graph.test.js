// @ts-check
import { describe, expect, it } from 'vitest';
import { buildGraph } from './graph.mjs';

describe('graph', () => {
  it('resolves aliases, extensions, index files and /src literals', () => {
    const t = {
      'src/a/index.js': '',
      'src/b.js': "import '@/a'; import './c';",
      'src/c.jsx': '',
      'e2e/x.spec.js': "go('/src/b.js')",
    };
    const g = buildGraph(Object.keys(t), (p) => t[/** @type {keyof typeof t} */ (p)]);
    expect([...(g.importers.get('src/a/index.js') ?? [])]).toEqual(['src/b.js']);
    expect([...(g.importers.get('src/c.jsx') ?? [])]).toEqual(['src/b.js']);
    expect([...(g.importers.get('src/b.js') ?? [])]).toEqual(['e2e/x.spec.js']);
    expect(g.incomplete).toEqual([]);
  });
});
