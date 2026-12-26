import { describe, expect, it } from 'vitest';
import { defineFeature } from '@/platform/features/defineFeature.js';
import { buildNav, EMPTY_NAV } from './nav.js';

const page = () => Promise.resolve({ default: () => null });
const nav = (
  /** @type {string} */ id,
  /** @type {string} */ route,
  order = 1,
  group = 'personal',
) => ({
  id,
  labelKey: `${id.split('.')[0]}.nav.item.label`,
  route,
  order,
  group,
});

const alpha = defineFeature({
  id: 'alpha',
  routes: [
    { id: 'alpha.home', path: '/alpha', chunk: page },
    { id: 'alpha.item', path: '/alpha/:key', chunk: page },
  ],
  navItems: [
    nav('alpha.b', 'alpha.home', 2),
    nav('alpha.a', 'alpha.home', 1),
    nav('alpha.p', 'alpha.item'),
  ],
  settingsPages: [
    { id: 'alpha.settings', route: 'alpha.home', titleKey: 'alpha.settings.title.label' },
  ],
  i18n: ['alpha'],
});
const beta = defineFeature({
  id: 'beta',
  routes: [{ id: 'beta.home', path: '/beta', chunk: page }],
  navItems: [nav('beta.x', 'beta.home', 1, 'workspace')],
  i18n: ['beta', 'beta_extra'],
});
const quiet = defineFeature({
  id: 'quiet',
  routes: [{ id: 'quiet.home', path: '/quiet', chunk: page }],
  i18n: ['quiet'],
});

describe('buildNav', () => {
  it('returns an empty model without features', () => {
    expect(buildNav([])).toEqual(EMPTY_NAV);
  });

  it('groups nav items in registry order and resolves route paths', () => {
    const { groups } = buildNav([beta, alpha]);
    expect(groups.map((g) => g.group)).toEqual(['personal', 'workspace']);
    expect(groups[0].items.map((i) => [i.id, i.to])).toEqual([
      ['alpha.a', '/alpha'],
      ['alpha.b', '/alpha'],
    ]);
    expect(groups[1].items[0]).toMatchObject({ id: 'beta.x', routeId: 'beta.home', to: '/beta' });
  });

  it('leaves out items whose route needs params', () => {
    const ids = buildNav([alpha]).groups.flatMap((g) => g.items.map((i) => i.id));
    expect(ids).not.toContain('alpha.p');
  });

  it('collects the namespaces of features that show nav items, sorted and unique', () => {
    expect(buildNav([quiet, beta, alpha]).namespaces).toEqual(['alpha', 'beta', 'beta_extra']);
  });

  it('points the settings slot at the settings shell', () => {
    expect(buildNav([alpha]).settingsTo).toBe('/settings');
    expect(buildNav([beta]).settingsTo).toBe('/settings');
  });
  it('never selects a feature settings route as the shell destination', () => {
    expect(buildNav([alpha]).settingsTo).toBe('/settings');
  });

  it('throws on a registry conflict instead of rendering a partial nav', () => {
    expect(() => buildNav([alpha, alpha])).toThrow(/registry invalid/);
  });
});
