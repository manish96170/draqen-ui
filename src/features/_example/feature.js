// Example feature: used by tests and docs, `dev: true` keeps it out of production bundles.
import { defineFeature } from '@/platform';
import { exampleCounter } from './counter.js';

export default defineFeature({
  id: '_example',
  dev: true,
  routes: [
    { id: 'example.home', path: '/_example', chunk: () => import('./ExamplePage.jsx') },
    {
      id: 'example.admin',
      path: '/_example/admin',
      guard: { atom: 'workspace.admin' },
      chunk: () => import('./ExamplePage.jsx'),
    },
    { id: 'example.crash', path: '/_example/crash/now', chunk: () => import('./CrashPage.jsx') },
    { id: 'example.item', path: '/_example/:itemId', chunk: () => import('./ExamplePage.jsx') },
  ],
  navItems: [
    {
      id: 'example.nav',
      labelKey: 'example.nav.home.label',
      route: 'example.home',
      order: 900,
      group: 'dev',
    },
  ],
  commands: [{ id: 'example.open', labelKey: 'example.command.open.label', run: () => undefined }],
  shortcuts: [{ id: 'example.open', chord: 'G X', scope: 'global' }],
  i18n: ['example'],
  reducers: { exampleCounter },
});
