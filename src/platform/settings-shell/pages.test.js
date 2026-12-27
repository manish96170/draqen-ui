import { expect, it } from 'vitest';
import { defineFeature } from '../features/defineFeature.js';
import { createRegistry } from '../features/registry.js';
import { resolveSettingsNav } from './model.js';
import { settingsPages } from './pages.js';

it('projects fake registered pages into groups and fails closed on missing atoms', () => {
  const chunk = () => Promise.resolve({});
  const feature = defineFeature({
    id: 'fake',
    routes: [
      { id: 'fake.one', path: '/fake-one', chunk, guard: { atom: 'read', entitlement: 'paid' } },
      { id: 'fake.two', path: '/fake-two', chunk },
      { id: 'fake.three', path: '/fake-three', chunk },
    ],
    settingsPages: [
      { id: 'fake.one', route: 'fake.one', titleKey: 'fake.page.one', group: 'issues' },
      { id: 'fake.two', route: 'fake.two', titleKey: 'fake.page.two', atom: 'read' },
      { id: 'fake.three', route: 'fake.three', titleKey: 'fake.page.three' },
    ],
  });
  const pages = settingsPages((key) => key, createRegistry([feature]).features);
  const groups = resolveSettingsNav({
    pages,
    session: { memberType: 'internal', permissions: ['read'] },
  });
  expect(groups.find((group) => group.id === 'issues')?.entries[0]).toMatchObject({
    id: 'fake.one',
    locked: true,
  });
  expect(groups.find((group) => group.id === 'administration')?.entries[0].id).toBe('fake.two');
  expect(groups.flatMap((group) => group.entries).some((page) => page.id === 'fake.three')).toBe(
    false,
  );
});

it('shows a registered notifications page in Personal for customers but not before it exists', () => {
  const translate = (/** @type {string} */ key) => key;
  const session = { memberType: 'customer', permissions: ['notify.read'] };
  expect(
    resolveSettingsNav({ pages: settingsPages(translate, []), session })[0].entries.map(
      (p) => p.id,
    ),
  ).toEqual(['preferences']);
  const feature = defineFeature({
    id: 'notify',
    routes: [
      {
        id: 'notify.settings',
        path: '/notify-settings',
        chunk: () => Promise.resolve({}),
        guard: { atom: 'notify.read' },
      },
    ],
    settingsPages: [
      { id: 'notifications', route: 'notify.settings', titleKey: 'notify.page.title' },
    ],
  });
  const pages = settingsPages(translate, createRegistry([feature]).features);
  const groups = resolveSettingsNav({ pages, session });
  expect(groups.map((g) => g.id)).toEqual(['personal']);
  expect(groups[0].entries.map((p) => p.id)).toEqual(['preferences', 'notifications']);
  expect(
    resolveSettingsNav({ pages, session: { ...session, permissions: [] } })[0].entries.map(
      (p) => p.id,
    ),
  ).toEqual(['preferences']);
});

it('preserves registry feature and declaration order within a group', () => {
  const chunk = () => Promise.resolve({});
  const make = (/** @type {string} */ id, /** @type {string[]} */ names) =>
    defineFeature({
      id,
      routes: names.map((name) => ({ id: `${id}.${name}`, path: `/${id}-${name}`, chunk })),
      settingsPages: names.map((name) => ({
        id: `${id}.${name}`,
        route: `${id}.${name}`,
        titleKey: 'fake.page.title',
        atom: 'read',
        group: 'issues',
      })),
    });
  const features = createRegistry([make('z', ['b', 'a']), make('a', ['b', 'a'])]).features;
  const groups = resolveSettingsNav({
    pages: settingsPages((key) => key, features),
    session: { memberType: 'internal', permissions: ['read'] },
  });
  expect(groups.find((g) => g.id === 'issues')?.entries.map((p) => p.id)).toEqual([
    'a.b',
    'a.a',
    'z.b',
    'z.a',
  ]);
});
