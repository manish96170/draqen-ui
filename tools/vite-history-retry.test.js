// @vitest-environment node
import { expect, it, vi } from 'vitest';
import viteConfig from '../vite.config.js';

it('gives the retry history module its own replay dependency URL', async () => {
  const config = /** @type {any} */ (viteConfig)({ command: 'build', mode: 'production' });
  const plugin = config.plugins.find((/** @type {any} */ p) => p.name === 'dq-history-retry');
  const resolve = vi.fn(async () => ({ id: 'retry-dependency' }));
  const importer = '/src/platform/shell/history-store.js?retry';
  expect(await plugin.resolveId.call({ resolve }, './history-replay.js', importer)).toEqual({
    id: 'retry-dependency',
  });
  expect(resolve).toHaveBeenCalledWith('./history-replay.js?retry', importer, { skipSelf: true });
  expect(
    await plugin.resolveId.call({ resolve }, './history-replay.js', importer.replace('?retry', '')),
  ).toBeUndefined();
});
