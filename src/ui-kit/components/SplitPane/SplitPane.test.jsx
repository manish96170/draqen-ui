// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { axeViolations } from '../../test/axe.js';
import { mountKit } from '../../test/mount.testkit.jsx';
import css from './SplitPane.css?dq';
import { SplitPane } from './index.jsx';

describe('SplitPane', () => {
  it('renders main and a labelled side landmark, with the default and a custom label', async () => {
    const host = await mountKit(
      <SplitPane sideWidth="20rem" side={<p>Preview</p>}>
        <p>Main</p>
      </SplitPane>,
    );
    const aside = /** @type {HTMLElement} */ (host.querySelector('aside'));
    expect(aside.getAttribute('aria-label')).toBe('Side panel');
    expect(aside.textContent).toBe('Preview');
    expect(host.querySelector('.dq-split__main')?.textContent).toBe('Main');
    expect(
      /** @type {HTMLElement} */ (host.querySelector('.dq-split__grid')).style.getPropertyValue(
        '--dq-split-side',
      ),
    ).toBe('20rem');
    const custom = await mountKit(<SplitPane sideLabel="Preview" side="x" />);
    expect(custom.querySelector('aside')?.getAttribute('aria-label')).toBe('Preview');
  });

  it('stacks by container width (not viewport) and never positions', () => {
    expect(css.shadow).toMatch(
      /@container \(max-width: 40rem\)[\s\S]*grid-template-columns:minmax\(0,1fr\)/,
    );
    expect(css.shadow).not.toMatch(/position|sticky/);
  });

  it('has no axe violations', async () => {
    const host = await mountKit(
      <SplitPane side={<p>Preview</p>}>
        <p>Main</p>
      </SplitPane>,
    );
    expect(await axeViolations(host)).toEqual([]);
  });
});
