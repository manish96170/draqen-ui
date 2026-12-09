import { describe, expect, it, vi } from 'vitest';
import { clearBranding, setBranding, suppressBranding, validateBranding } from './branding.js';
import { contrastRatio } from './color.js';

const root = () => document.createElement('div');

describe('validateBranding', () => {
  it('accepts a brand accent and derives readable text and a hover colour', () => {
    const r = validateBranding({ 'accent-solid': '#0F766E' });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.values['accent-solid']).toBe('#0f766e');
    expect(
      contrastRatio(r.values['text-on-accent'], r.values['accent-solid']),
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      contrastRatio(r.values['text-on-accent'], r.values['accent-solid-hover']),
    ).toBeGreaterThanOrEqual(4.5);
  });

  it('expands #rgb', () => {
    const r = validateBranding({ 'accent-solid': '#036' });
    expect(r.ok && r.values['accent-solid']).toBe('#003366');
  });

  it.each([
    ['url()', 'url(https://evil.example/x.png)'],
    ['expression()', 'expression(alert(1))'],
    ['var() injection', 'var(--dq-text-primary)'],
    ['var() with fallback', 'var(--x, red)'],
    ['rgb()', 'rgb(0 0 0)'],
    ['named colour', 'red'],
    ['semicolon injection', '#fff; background: url(x)'],
    ['closing brace', '#fff}'],
    ['import', '#fff;@import url(x)'],
    ['trailing space', '#ffffff '],
    ['8 digit hex', '#ffffffff'],
    ['non-string', 123],
  ])('rejects %s', (_n, value) => {
    const r = validateBranding({ 'accent-solid': value });
    expect(r.ok).toBe(false);
  });

  it.each([
    'focus-ring',
    'bg-app',
    'danger-solid',
    'font-sans',
    '__proto__',
    'accent-solid; x',
    '--dq-accent-solid',
    'constructor',
  ])('rejects the non-brandable token name %s', (name) => {
    const r = validateBranding(JSON.parse(`{${JSON.stringify(name)}: "#123456"}`));
    expect(r.ok).toBe(false);
  });

  it('rejects an accent no text colour can sit on (mid-grey 4.5:1 on neither white nor black)', () => {
    const r = validateBranding({ 'accent-solid': '#777777' });
    expect(r.ok).toBe(false);
  });

  it('rejects a text-on-accent that fails AA and one without an accent', () => {
    expect(validateBranding({ 'accent-solid': '#0F766E', 'text-on-accent': '#777777' }).ok).toBe(
      false,
    );
    expect(validateBranding({ 'text-on-accent': '#FFFFFF' }).ok).toBe(false);
  });

  it('rejects a hover colour without an accent, and an explicit hover that fails AA', () => {
    expect(validateBranding({ 'accent-solid-hover': '#0A5A54' }).ok).toBe(false);
    expect(
      validateBranding({ 'accent-solid': '#0F766E', 'accent-solid-hover': '#777777' }).ok,
    ).toBe(false);
    expect(
      validateBranding({ 'accent-solid': '#0F766E', 'accent-solid-hover': '#0A5A54' }).ok,
    ).toBe(true);
  });

  it('derives a hover colour that holds AA for light accents with dark text', () => {
    const r = validateBranding({ 'accent-solid': '#FDE68A' });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(
      contrastRatio(r.values['text-on-accent'], r.values['accent-solid-hover']),
    ).toBeGreaterThanOrEqual(4.5);
    expect(r.values['accent-solid-hover']).not.toBe(r.values['accent-solid']);
  });

  it('rejects non-objects', () => {
    expect(validateBranding(/** @type {any} */ (null)).ok).toBe(false);
  });
});

describe('setBranding / clearBranding', () => {
  it('applies as inline !important custom properties and clears them again', () => {
    const el = root();
    const spy = vi.spyOn(el.style, 'setProperty');
    const r = setBranding(el, { 'accent-solid': '#0F766E' });
    expect(r.ok).toBe(true);
    expect(el.style.getPropertyValue('--dq-accent-solid')).toBe('#0f766e');
    expect(spy).toHaveBeenCalledWith('--dq-accent-solid', '#0f766e', 'important');
    expect(el.style.getPropertyValue('--dq-text-on-accent')).not.toBe('');
    clearBranding(el);
    expect(el.getAttribute('style') ?? '').not.toContain('--dq-');
  });

  it('applies nothing when anything is invalid and keeps the previous branding', () => {
    const el = root();
    setBranding(el, { 'accent-solid': '#0F766E' });
    const before = el.getAttribute('style');
    const r = setBranding(el, { 'accent-solid': '#123456', 'focus-ring': '#000000' });
    expect(r.ok).toBe(false);
    expect(el.getAttribute('style')).toBe(before);
  });

  it('a second call replaces the first (no stale hover colour)', () => {
    const el = root();
    setBranding(el, { 'accent-solid': '#0F766E', 'accent-solid-hover': '#0A5A54' });
    setBranding(el, { 'accent-solid': '#7C3AED' });
    expect(el.style.getPropertyValue('--dq-accent-solid-hover')).not.toBe('#0a5a54');
  });
});

describe('suppressBranding (high contrast, forced colours)', () => {
  it('withholds the brand while suppressed and restores it afterwards', () => {
    const el = root();
    setBranding(el, { 'accent-solid': '#0F766E' });
    suppressBranding(el, true);
    expect(el.getAttribute('style') ?? '').not.toContain('--dq-');
    suppressBranding(el, false);
    expect(el.style.getPropertyValue('--dq-accent-solid')).toBe('#0f766e');
  });

  it('does not apply a brand set while suppressed until suppression ends', () => {
    const el = root();
    suppressBranding(el, true);
    expect(setBranding(el, { 'accent-solid': '#0F766E' }).ok).toBe(true);
    expect(el.getAttribute('style') ?? '').not.toContain('--dq-');
    suppressBranding(el, false);
    expect(el.style.getPropertyValue('--dq-accent-solid')).toBe('#0f766e');
    clearBranding(el);
    suppressBranding(el, true);
    suppressBranding(el, false);
    expect(el.getAttribute('style') ?? '').not.toContain('--dq-');
  });
});
