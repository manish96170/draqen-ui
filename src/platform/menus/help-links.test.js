import { describe, expect, it } from 'vitest';
import { HELP_LINKS, helpEntries, httpsUrl, resolveHelpLinks } from './help-links.js';

const ids = (/** @type {Parameters<typeof helpEntries>[0]} */ o) =>
  helpEntries(o)?.entries.map((e) => e.id);

describe('httpsUrl', () => {
  it('accepts https only, at most 2,048 characters', () => {
    expect(httpsUrl('https://docs.example.test/a?b=1')).toBe('https://docs.example.test/a?b=1');
    for (const bad of [
      'http://example.test',
      'javascript:alert(1)',
      'data:text/html,x',
      '//example.test',
      'example.test',
      '',
      '  ',
      null,
      42,
      `https://example.test/${'a'.repeat(2048)}`,
    ]) {
      expect(httpsUrl(bad)).toBeNull();
    }
  });
});

describe('help links are settings, off by default (PAR-1)', () => {
  it('builds in no URL: nothing set means no link', () => {
    expect(resolveHelpLinks({})).toEqual({});
    expect(helpEntries({ staff: true })).toEqual({
      menu: false,
      entries: [expect.objectContaining({ id: 'shortcuts' })],
    });
  });

  it('every registry key shows its entry, in order, once set', () => {
    const settings = Object.fromEntries(
      HELP_LINKS.map((l) => [l.setting, `https://x.test/${l.id}`]),
    );
    expect(ids({ staff: true, settings })).toEqual([
      'shortcuts',
      'docs',
      'contact',
      'community',
      'status',
      'changelog',
    ]);
    expect(helpEntries({ staff: true, settings })?.menu).toBe(true);
  });

  it('drops a setting that is not https', () => {
    expect(ids({ staff: true, settings: { 'help.docs_url': 'http://x.test' } })).toEqual([
      'shortcuts',
    ]);
  });

  it('a host features.help key overrides the workspace value, an empty one hides it', () => {
    const settings = {
      'help.docs_url': 'https://ws.test/d',
      'help.status_url': 'https://ws.test/s',
    };
    const host = { help: { docs_url: 'https://host.test/d', status_url: '' } };
    expect(resolveHelpLinks({ settings, host })).toEqual({ docs: 'https://host.test/d' });
  });

  it('Download apps needs the host flag with an https URL', () => {
    expect(ids({ staff: true })).not.toContain('download');
    expect(ids({ staff: true, host: { downloadApp: true } })).not.toContain('download');
    expect(ids({ staff: true, host: { downloadApp: 'https://apps.test/get' } })).toEqual([
      'shortcuts',
      'download',
    ]);
  });

  it('customers get no help button unless the host sets features.help.customers', () => {
    const settings = { 'help.docs_url': 'https://ws.test/d' };
    expect(helpEntries({ staff: false, settings })).toBeNull();
    expect(
      helpEntries({ staff: false, settings, host: { help: { customers: 'yes' } } }),
    ).toBeNull();
    expect(ids({ staff: false, settings, host: { help: { customers: true } } })).toEqual([
      'shortcuts',
      'docs',
    ]);
  });
});
