import { describe, expect, it, vi } from 'vitest';
import {
  applyTextScale,
  createMemoryAdapter,
  getTextScale,
  setTextScale,
  TEXT_SCALES,
} from './text-scale.js';

describe('text scale', () => {
  it('has the three steps of F26-U43', () => {
    expect(TEXT_SCALES).toEqual({ small: 0.875, medium: 1, large: 1.125 });
  });

  it('reads through the injected adapter and defaults to medium', () => {
    expect(getTextScale(createMemoryAdapter())).toBe('medium');
    expect(getTextScale(createMemoryAdapter('large'))).toBe('large');
    expect(getTextScale(createMemoryAdapter('huge'))).toBe('medium');
    expect(getTextScale({ get: () => undefined, set() {} })).toBe('medium');
  });

  it('stores through the adapter, applies --dq-font-scale as important, rejects unknown steps', () => {
    const adapter = createMemoryAdapter();
    const root = document.createElement('div');
    const spy = vi.spyOn(root.style, 'setProperty');
    setTextScale('large', adapter, root);
    expect(adapter.get()).toBe('large');
    expect(root.style.getPropertyValue('--dq-font-scale')).toBe('1.125');
    expect(spy).toHaveBeenCalledWith('--dq-font-scale', '1.125', 'important');
    expect(() => setTextScale('1.25', adapter)).toThrow(RangeError);
    expect(() => setTextScale('__proto__', adapter)).toThrow(RangeError);
    expect(adapter.get()).toBe('large');
  });

  it('applyTextScale falls back to 1 for garbage', () => {
    const root = document.createElement('div');
    applyTextScale(root, 'nope');
    expect(root.style.getPropertyValue('--dq-font-scale')).toBe('1');
  });
});
