import { describe, expect, it } from 'vitest';
import { createTourSettings, shouldStartTour, TOUR_KEYS } from './tour-settings.js';

describe('tour switches', () => {
  it('first run only: completed or dismissed tours do not start again', () => {
    const s = createTourSettings();
    expect(shouldStartTour(s.getState(), 't')).toBe(true);
    s.mark('t', 'dismissed');
    expect(shouldStartTour(s.getState(), 't')).toBe(false);
    expect(shouldStartTour(s.getState(), 'other')).toBe(true);
  });

  it('the admin switch is a kill switch, even for an explicit start', () => {
    const s = createTourSettings({ initial: { adminEnabled: false } });
    expect(shouldStartTour(s.getState(), 't')).toBe(false);
    expect(shouldStartTour(s.getState(), 't', { explicit: true })).toBe(false);
  });

  it('the user switch blocks the automatic start only', () => {
    const s = createTourSettings();
    s.setUserDisabled(true);
    expect(shouldStartTour(s.getState(), 't')).toBe(false);
    expect(shouldStartTour(s.getState(), 't', { explicit: true })).toBe(true);
  });

  it('persists through the kv shape and loads back; failures are swallowed', async () => {
    /** @type {Map<string, unknown>} */
    const mem = new Map();
    const kv = {
      get: async (/** @type {string} */ k) => mem.get(k),
      set: async (/** @type {string} */ k, /** @type {unknown} */ v) => void mem.set(k, v),
    };
    const a = createTourSettings({ kv });
    a.setUserDisabled(true);
    a.mark('t', 'completed');
    await Promise.resolve();
    expect(mem.get(TOUR_KEYS.disabled)).toBe(true);
    const b = createTourSettings({ kv });
    await b.load();
    expect(b.getState()).toMatchObject({ userDisabled: true, completed: { t: 'completed' } });
    const bad = createTourSettings({
      kv: {
        get: async () => {
          throw new Error('x');
        },
        set: async () => {
          throw new Error('x');
        },
      },
    });
    await bad.load();
    bad.setAdminEnabled(false);
    expect(bad.getState().adminEnabled).toBe(false);
  });
});
