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
