// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { buildNotices } from './gen-third-party-notices.mjs';

const lock = {
  packages: {
    '': {},
    'node_modules/a': { version: '1.0.0', license: 'MIT' },
    'node_modules/b': { version: '2.0.0', license: 'Apache-2.0', dev: true },
    'node_modules/x/node_modules/b': { version: '2.0.0', license: 'Apache-2.0', dev: true },
    'node_modules/c': { version: '3.0.0', dev: true },
    'node_modules/d': { version: '1.0.0', license: 'ISC' },
    'node_modules/d2': { name: 'd', version: '1.0.0', license: 'ISC', dev: true },
  },
};
const text = buildNotices(lock, {
  copyright: { a: 'Copyright (c) A' },
  licence: { c: 'MIT (read by hand)' },
});

describe('buildNotices', () => {
  it('splits runtime and dev by the lockfile dev flag, one row per name@version', () => {
    const [runtime, dev] = text.split('## Development and build tooling');
    expect(runtime).toContain('| a | 1.0.0 | MIT | Copyright (c) A |');
    expect(runtime).toContain('| d | 1.0.0 | ISC | see LICENSE in the package |');
    expect(dev.match(/\| b \|/g)).toHaveLength(1);
    expect(dev).toContain('| c | 3.0.0 | MIT (read by hand) |');
    expect(dev).not.toContain('| d |');
  });

  it('is deterministic', () => {
    expect(buildNotices(lock, { copyright: {}, licence: {} })).toBe(
      buildNotices(lock, { copyright: {}, licence: {} }),
    );
  });
});
