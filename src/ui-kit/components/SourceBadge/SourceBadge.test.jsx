// @vitest-environment jsdom
import { expect, it } from 'vitest';
import { axeViolations } from '../../test/axe.js';
import { mountShadow } from '../../test/mount-shadow.testkit.jsx';
import { SourceBadge } from './index.jsx';
it('shows source and icon inside a shadow root', async () => {
  const root = await mountShadow(<SourceBadge source="locked" from="Workspace" />);
  expect(root.textContent).toContain('Locked · Workspace');
  expect(root.querySelector('svg')).not.toBeNull();
  expect(await axeViolations(/** @type {HTMLDivElement} */ (root.querySelector('div')))).toEqual(
    [],
  );
});
