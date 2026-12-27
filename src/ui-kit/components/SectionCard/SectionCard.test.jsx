// @vitest-environment jsdom
import { expect, it } from 'vitest';
import { axeViolations } from '../../test/axe.js';
import { mountShadow } from '../../test/mount-shadow.testkit.jsx';
import { SectionCard } from './index.jsx';
it('names the section using its heading in a shadow root', async () => {
  const root = await mountShadow(<SectionCard title="Appearance">Content</SectionCard>);
  expect(root.querySelector('section')?.getAttribute('aria-labelledby')).toBe(
    root.querySelector('h3')?.id,
  );
  expect(await axeViolations(/** @type {HTMLDivElement} */ (root.querySelector('div')))).toEqual(
    [],
  );
});
