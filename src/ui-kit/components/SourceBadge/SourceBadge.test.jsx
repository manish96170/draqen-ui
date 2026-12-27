// @vitest-environment jsdom
import { expect, it } from 'vitest';
import { axeViolations } from '../../test/axe.js';
import { mountShadow } from '../../test/mount-shadow.testkit.jsx';
import { SourceBadge } from './index.jsx';
import { I18nProvider } from '@/platform/i18n/react.js';
import { createI18n } from '@/platform/i18n/runtime.js';
it('shows source and icon inside a shadow root', async () => {
  const root = await mountShadow(<SourceBadge source="locked" from="Workspace" />);
  expect(root.textContent).toContain('Locked · Workspace');
  expect(root.querySelector('svg')).not.toBeNull();
  expect(await axeViolations(/** @type {HTMLDivElement} */ (root.querySelector('div')))).toEqual(
    [],
  );
});

it('lets the translated message reorder source and label', async () => {
  const i18n = createI18n({
    locale: 'en',
    dev: false,
    loaders: async () => ({
      'common.setting.source.label': 'Inherited',
      'common.setting.source_origin.label': 'From {from}: {label}',
    }),
  });
  await i18n.load(['common']);
  const root = await mountShadow(
    <I18nProvider i18n={i18n}>
      <SourceBadge from="Workspace" />
    </I18nProvider>,
  );
  expect(root.textContent).toBe('From Workspace: Inherited');
});
