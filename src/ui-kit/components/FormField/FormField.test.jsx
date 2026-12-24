// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import css from './FormField.css?dq';
import { axeViolations } from '../../test/axe.js';
import { mountKit } from '../../test/mount.testkit.jsx';
import { Checkbox } from '../Checkbox/index.jsx';
import { Input } from '../Input/index.jsx';
import { RadioGroup } from '../RadioGroup/index.jsx';
import { Select } from '../Select/index.jsx';
import { Switch } from '../Switch/index.jsx';
import { FormField } from './index.jsx';

const text = (/** @type {string | null} */ ids) =>
  (ids ?? '')
    .split(' ')
    .filter(Boolean)
    .map((id) => document.getElementById(id)?.textContent);

describe('FormField', () => {
  it('links the label, hint and error to the control', async () => {
    const host = await mountKit(
      <FormField label="Email" hint="Work address" error="Not an email" required>
        <Input />
      </FormField>,
    );
    const el = /** @type {HTMLInputElement} */ (host.querySelector('input'));
    expect(el.labels?.[0]?.textContent).toContain('Email');
    expect(text(el.getAttribute('aria-describedby'))).toEqual(['Work address', 'Not an email']);
    expect(el.getAttribute('aria-invalid')).toBe('true');
    expect(el.required).toBe(true);
  });

  it('has no description or invalid state without hint and error', async () => {
    const host = await mountKit(
      <FormField label="Name">
        <Input />
      </FormField>,
    );
    const el = /** @type {HTMLInputElement} */ (host.querySelector('input'));
    expect(el.hasAttribute('aria-describedby')).toBe(false);
    expect(el.hasAttribute('aria-invalid')).toBe(false);
  });

  it('keeps one polite live region mounted so a new error is announced', async () => {
    const host = await mountKit(
      <FormField label="Name">
        <Input />
      </FormField>,
    );
    expect(host.querySelector('.dq-field__notes')?.getAttribute('aria-live')).toBe('polite');
  });

  it('marks required with a hidden asterisk and optional with the translated suffix', async () => {
    const host = await mountKit(
      <>
        <FormField label="A" required>
          <Input />
        </FormField>
        <FormField label="B" optional>
          <Input />
        </FormField>
      </>,
    );
    expect(host.querySelector('.dq-field__mark')?.getAttribute('aria-hidden')).toBe('true');
    expect(host.querySelector('.dq-field__optional')?.textContent).toBe(' (Optional)');
  });

  it('wires every control type', async () => {
    const host = await mountKit(
      <>
        <FormField label="Pick" hint="h1">
          <Select options={[{ id: 'a', label: 'A' }]} />
        </FormField>
        <FormField label="Choice" hint="h2">
          <RadioGroup options={[{ id: 'a', label: 'A' }]} />
        </FormField>
        <FormField label="Agree" hint="h3" error="Required">
          <Checkbox />
        </FormField>
        <FormField label="Alerts" hint="h4">
          <Switch />
        </FormField>
      </>,
    );
    const group = /** @type {HTMLElement} */ (host.querySelector('[role="radiogroup"]'));
    expect(text(group.getAttribute('aria-labelledby'))[0]).toContain('Choice');
    expect(text(group.getAttribute('aria-describedby'))).toEqual(['h2']);
    const cb = /** @type {HTMLInputElement} */ (
      host.querySelector('input[type="checkbox"]:not([role])')
    );
    expect(text(cb.getAttribute('aria-describedby'))).toEqual(['h3', 'Required']);
    expect(host.querySelector('[role="switch"]')?.getAttribute('aria-describedby')).toBeTruthy();
    expect(await axeViolations(host)).toEqual([]);
  });

  it('the label targets the control even when it has its own id', async () => {
    const host = await mountKit(
      <FormField label="Name">
        <Input id="mine" />
      </FormField>,
    );
    const el = /** @type {HTMLInputElement} */ (host.querySelector('input'));
    expect(el.labels?.[0]?.textContent).toContain('Name');
  });

  it('passes required and invalid to a Switch', async () => {
    const host = await mountKit(
      <FormField label="Terms" required error="Needed">
        <Switch />
      </FormField>,
    );
    const el = /** @type {HTMLElement} */ (host.querySelector('[role="switch"]'));
    expect(el.getAttribute('aria-required')).toBe('true');
    expect(el.getAttribute('aria-invalid')).toBe('true');
  });

  it('has no axe violations with an error', async () => {
    const host = await mountKit(
      <FormField label="Email" error="Bad">
        <Input />
      </FormField>,
    );
    expect(await axeViolations(host)).toEqual([]);
  });
});

describe('FormField styles', () => {
  it('uses text tokens and keeps the error visible beyond colour (icon rule present)', () => {
    expect(css.shadow).toMatch(/font-size:\s*var\(--dq-text-xs\)/);
    expect(css.shadow).not.toMatch(/font-size:\s*[\d.]+px/);
    expect(css.shadow).toMatch(/\.dq-field__error \.dq-icon/);
  });
});
