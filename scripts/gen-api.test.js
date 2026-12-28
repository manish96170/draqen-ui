import { describe, expect, it } from 'vitest';
import {
  assertSpecMatchesPin,
  findDrift,
  formatPin,
  parsePin,
  specPolicy,
  withHeader,
  sha256Of,
  tagFile,
} from './gen-api.mjs';

const spec = new TextEncoder().encode('openapi: 3.1.0\n');
const pin = { repo: 'o/r', tag: 'contract-v20261227-5dca1a1', sha256: sha256Of(spec) };
const file = (/** @type {typeof pin} */ p, body = 'x') => withHeader(p, `${body}\n`);

describe('gen-api pin', () => {
  it('round-trips and ignores comments', () => {
    expect(parsePin(formatPin(pin))).toEqual(pin);
  });

  it('rejects malformed pins', () => {
    expect(() => parsePin('repo=o/r\ntag=main\nsha256=' + pin.sha256)).toThrow(/tag/);
    expect(() => parsePin('repo=o/r\ntag=' + pin.tag + '\nsha256=abc')).toThrow(/sha256/);
    expect(() => parsePin('tag=' + pin.tag)).toThrow(/repo/);
  });

  it('checks the spec bytes against the pin', () => {
    expect(() => assertSpecMatchesPin(spec, pin)).not.toThrow();
    expect(() => assertSpecMatchesPin(new TextEncoder().encode('other'), pin)).toThrow(
      /does not match/,
    );
  });

  it('names files after tags', () => {
    expect(tagFile('Access Tools')).toBe('access-tools.ts');
    expect(tagFile('api-keys')).toBe('api-keys.ts');
  });
});

describe('gen-api drift', () => {
  const committed = new Map([['a.ts', file(pin)]]);

  it('is clean when headers match and output is identical', () => {
    expect(findDrift(pin, committed, new Map(committed))).toEqual([]);
  });

  it('flags a header that disagrees with the pin file', () => {
    const bumped = { ...pin, sha256: 'f'.repeat(64) };
    expect(findDrift(bumped, committed, null)[0]).toMatch(/a\.ts: header pins/);
  });

  it('flags a hand-edited body', () => {
    const edited = new Map([['a.ts', `${file(pin)}// edit\n`]]);
    expect(findDrift(pin, edited, null)[0]).toMatch(/edited by hand/);
  });

  it('flags a missing header and an empty client', () => {
    expect(findDrift(pin, new Map([['a.ts', 'x']]), null)[0]).toMatch(/missing generated header/);
    expect(findDrift(pin, new Map(), null)[0]).toMatch(/no generated client/);
  });

  it('flags stale, missing and removed files only when the spec was regenerated', () => {
    const expected = new Map([
      ['a.ts', file(pin, 'changed')],
      ['b.ts', file(pin)],
    ]);
    const problems = findDrift(pin, new Map([...committed, ['c.ts', file(pin)]]), expected);
    expect(problems).toEqual([
      'a.ts: stale, differs from the pinned contract',
      'b.ts: missing from the committed client',
      'c.ts: no longer in the contract',
    ]);
    expect(findDrift(pin, committed, null)).toEqual([]);
  });
});

describe('gen-api spec policy', () => {
  it('runs when the spec is there, skips offline, fails on CI', () => {
    expect(specPolicy(false, true)).toBe('run');
    expect(specPolicy(false, false)).toBe('run');
    expect(specPolicy(true, false)).toBe('skip');
    expect(specPolicy(true, true)).toBe('fail');
  });
});
