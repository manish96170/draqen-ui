import { afterEach, expect, it, vi } from 'vitest';
import { createKeymap } from '@/platform/keymap/keymap.js';
import { createPrefsState, viewOf } from './prefs-model.js';
import { startPrefs } from './prefs-start.js';

afterEach(() => vi.unstubAllEnvs());

it('does not let a stale asynchronous startup apply or dispose the newer keymap', async () => {
  vi.stubEnv('VITE_DRAQEN_PREFS_API', 'true');
  const keymap = createKeymap({ platform: 'win' });
  keymap.define([{ id: 'a', keys: ['Mod+k'] }]);
  /** @type {((value: any) => void)[]} */ const requests = [];
  const http = { get: () => new Promise((resolve) => requests.push(resolve)) };
  const common = {
    http,
    rootEl: document.createElement('div'),
    theme: { set: vi.fn() },
    i18n: { setFormat: vi.fn(), setLocale: vi.fn() },
    host: () => ({ theme: null, density: null }),
    keymap,
  };
  let current = 1;
  const old = startPrefs(/** @type {any} */ ({ ...common, isCurrent: () => current === 1 }));
  current = 2;
  const newer = startPrefs(/** @type {any} */ ({ ...common, isCurrent: () => current === 2 }));
  const view = (/** @type {string} */ chord) =>
    viewOf(createPrefsState({ values: { shortcut_overrides: { v: 1, bindings: { a: chord } } } }));
  requests[1](view('y'));
  const live = await newer;
  expect(keymap.keysOf('a')).toEqual(['y']);
  requests[0](view('x'));
  const stale = await old;
  expect(keymap.keysOf('a')).toEqual(['y']);
  stale?.dispose();
  expect(keymap.keysOf('a')).toEqual(['y']);
  live?.dispose();
  keymap.dispose();
});
