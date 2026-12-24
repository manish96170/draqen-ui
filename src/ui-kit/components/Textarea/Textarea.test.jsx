// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { axeViolations } from '../../test/axe.js';
import { mountKit } from '../../test/mount.testkit.jsx';
import { FormField } from '../FormField/index.jsx';
import { Textarea } from './index.jsx';

describe('Textarea', () => {
  it('defaults to 3 rows, passes props and shows the invalid state', async () => {
    const host = await mountKit(<Textarea aria-label="Notes" invalid maxLength={50} />);
    const el = /** @type {HTMLTextAreaElement} */ (host.querySelector('textarea'));
    expect(el.rows).toBe(3);
    expect(el.maxLength).toBe(50);
    expect(el.getAttribute('aria-invalid')).toBe('true');
  });

  it('takes its label and description from a FormField', async () => {
    const host = await mountKit(
      <FormField label="Notes" hint="Optional context" required>
        <Textarea />
      </FormField>,
    );
    const el = /** @type {HTMLTextAreaElement} */ (host.querySelector('textarea'));
    expect(el.labels?.[0]?.textContent).toContain('Notes');
    expect(el.required).toBe(true);
    expect(document.getElementById(el.getAttribute('aria-describedby') ?? '')?.textContent).toBe(
      'Optional context',
    );
  });

  it('has no axe violations', async () => {
    const host = await mountKit(<Textarea aria-label="Notes" readOnly defaultValue="x" />);
    expect(await axeViolations(host)).toEqual([]);
  });
});
