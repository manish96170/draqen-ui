import { describe, expect, it } from 'vitest';
import { createGlobLoader } from './loader.js';

describe('createGlobLoader name check', () => {
  const load = createGlobLoader();

  it('loads a catalogue that exists', async () => {
    const mod = await load('en', 'example');
    expect(mod).toBeTruthy();
  });

  it('resolves null for a missing file', async () => {
    expect(await load('en', 'missing')).toBeNull();
    expect(await load('xx', 'example')).toBeNull();
  });

  it.each([
    ['../en', 'example'],
    ['en', '../en/example'],
    ['en/', 'example'],
    ['en', 'example.json'],
    ['en', 'ex ample'],
    ['', 'example'],
    ['en', ''],
    ['1en', 'example'],
    ['en', '_example'],
    ['en', 'a/b'],
    ['en\u0000', 'example'],
  ])('rejects unsafe name (%j, %j) without a lookup', async (lang, ns) => {
    expect(await load(lang, ns)).toBeNull();
  });

  it('rejects inherited object keys', async () => {
    expect(await load('constructor', 'toString')).toBeNull();
    expect(await load('__proto__', 'x')).toBeNull();
  });
});
