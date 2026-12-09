import { afterEach, describe, expect, it, vi } from 'vitest';
import { claimPageMode, normalizeMode, releasePageMode, resolveMountMode } from './mount-mode.js';

describe('resolveMountMode', () => {
  const base = { embedded: false, mode: null, mount: null, canShadow: true };

  it('auto: embedded attribute and attachShadow -> shadow', () => {
    expect(resolveMountMode({ ...base, embedded: true })).toBe('shadow');
    expect(resolveMountMode({ ...base, mode: 'embedded' })).toBe('shadow');
    expect(resolveMountMode({ ...base, mode: 'fullscreen' })).toBe('shadow');
  });

  it('auto: not embedded -> light (standalone, Capacitor, Tauri)', () => {
    expect(resolveMountMode(base)).toBe('light');
    expect(resolveMountMode({ ...base, mode: 'standalone' })).toBe('light');
  });

  it('no attachShadow -> light, whatever was asked', () => {
    expect(resolveMountMode({ ...base, embedded: true, canShadow: false })).toBe('light');
    expect(resolveMountMode({ ...base, mount: 'shadow', canShadow: false })).toBe('light');
  });

  it('explicit mount overrides auto', () => {
    expect(resolveMountMode({ ...base, embedded: true, mount: 'light' })).toBe('light');
    expect(resolveMountMode({ ...base, mount: 'shadow' })).toBe('shadow');
  });
});

describe('normalizeMode', () => {
  it('defaults by embedded flag and rejects unknown values', () => {
    expect(normalizeMode(null, true)).toBe('embedded');
    expect(normalizeMode('nope', false)).toBe('standalone');
    expect(normalizeMode('fullscreen', false)).toBe('fullscreen');
  });
});

describe('page mount-mode claim', () => {
  afterEach(() => vi.restoreAllMocks());

  it('warns and keeps the page mode when a second element asks for another mode', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(claimPageMode('shadow')).toBe('shadow');
    expect(claimPageMode('shadow')).toBe('shadow');
    expect(warn).not.toHaveBeenCalled();
    expect(claimPageMode('light')).toBe('shadow');
    expect(warn).toHaveBeenCalledOnce();
    [1, 2, 3].forEach(releasePageMode);
  });

  it('lets the next element choose once every element is gone', () => {
    expect(claimPageMode('light')).toBe('light');
    releasePageMode();
    expect(claimPageMode('shadow')).toBe('shadow');
    releasePageMode();
  });
});
