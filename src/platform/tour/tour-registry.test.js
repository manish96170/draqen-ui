import { describe, expect, it } from 'vitest';
import { createTourRegistry, validateTour } from './tour-registry.js';

const step = (/** @type {string} */ id, target = 'demo.area.button') => ({
  id,
  target,
  titleKey: 'tour.demo.step.title',
  bodyKey: 'tour.demo.step.body',
});
const def = (/** @type {string} */ id = 'demo.tour') => ({ id, steps: [step('a')] });

describe('tour registry', () => {
  it('registers and returns definitions', async () => {
    const r = createTourRegistry();
    r.register(def());
    expect((await r.get('demo.tour'))?.id).toBe('demo.tour');
    expect(await r.get('nope')).toBeNull();
    expect(r.ids()).toEqual(['demo.tour']);
    expect(() => r.register(def())).toThrow(/already/);
  });

  it('loads lazily once and validates the loaded definition', async () => {
    const r = createTourRegistry();
    let loads = 0;
    r.registerLazy('demo.tour', async () => {
      loads += 1;
      return { default: def() };
    });
    await r.get('demo.tour');
    await r.get('demo.tour');
    expect(loads).toBe(1);
  });

  it('a failing or malformed lazy definition means no tour', async () => {
    const r = createTourRegistry();
    r.registerLazy('a', async () => {
      throw new Error('chunk failed');
    });
    r.registerLazy('b', async () => ({ default: { id: 'b', steps: [] } }));
    expect(await r.get('a')).toBeNull();
    expect(await r.get('b')).toBeNull();
  });

  it('rejects CSS selectors, duplicate step ids and missing keys', () => {
    expect(() => validateTour({ id: 'x', steps: [step('a', '.btn > span')] })).toThrow(
      /data-tour-id/,
    );
    expect(() => validateTour({ id: 'x', steps: [step('a'), step('a')] })).toThrow(/duplicate/);
    expect(() => validateTour({ id: 'x', steps: [{ ...step('a'), bodyKey: '' }] })).toThrow(/keys/);
    expect(() => validateTour({ id: 'Bad Id', steps: [step('a')] })).toThrow(/bad id/);
  });
});
