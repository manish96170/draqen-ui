// Tour switches and progress. Setting keys follow the plan (docs/ui/ONBOARDING-TOUR.md section 4):
//   `tour.enabled`   admin setting, default ON (kill switch: false skips the chunk import entirely)
//   `tour.disabled`  per-user preference, default false
//   `tour.completed` per-user map tourId -> 'completed' | 'dismissed'
// TODO(prefs-platform): the settings registry has no `tour.enabled` entry and `/v1/me/prefs` is not durable yet, so
// values live in memory, with an optional async store (the shell `kv` adapter shape: get(key), set(key, value))
// for persistence. Features never read localStorage (F26 RULE-1). Wire to prefs and settings when they land.

export const TOUR_KEYS = Object.freeze({
  enabled: 'tour.enabled',
  disabled: 'tour.disabled',
  completed: 'tour.completed',
});

/**
 * @typedef {{ adminEnabled: boolean, userDisabled: boolean, completed: Record<string, 'completed' | 'dismissed'> }} TourSettingsState
 * @typedef {{ get(key: string): Promise<unknown>, set(key: string, value: unknown): Promise<unknown> }} TourKv
 * @typedef {{ getState(): TourSettingsState, subscribe(fn: () => void): () => void, load(): Promise<void>,
 *   setAdminEnabled(v: boolean): void, setUserDisabled(v: boolean): void,
 *   mark(tourId: string, how: 'completed' | 'dismissed'): void }} TourSettings
 */

/** @param {{ kv?: TourKv, initial?: Partial<TourSettingsState> }} [o] @returns {TourSettings} */
export function createTourSettings({ kv, initial } = {}) {
  /** @type {TourSettingsState} */
  let state = { adminEnabled: true, userDisabled: false, completed: {}, ...initial };
  const subs = new Set();
  /** @param {Partial<TourSettingsState>} patch @param {string} [key] @param {unknown} [value] */
  const update = (patch, key, value) => {
    state = { ...state, ...patch };
    // Persistence failures never block the app.
    if (kv && key) kv.set(key, value).catch(() => {});
    for (const fn of [...subs]) fn();
  };
  return {
    getState: () => state,
    subscribe(fn) {
      subs.add(fn);
      return () => subs.delete(fn);
    },
    async load() {
      if (!kv) return;
      try {
        const [e, d, c] = await Promise.all(Object.values(TOUR_KEYS).map((k) => kv.get(k)));
        state = {
          adminEnabled: typeof e === 'boolean' ? e : state.adminEnabled,
          userDisabled: typeof d === 'boolean' ? d : state.userDisabled,
          completed:
            c && typeof c === 'object'
              ? { .../** @type {any} */ (c), ...state.completed }
              : state.completed,
        };
        for (const fn of [...subs]) fn();
      } catch {}
    },
    setAdminEnabled: (v) => update({ adminEnabled: v }, TOUR_KEYS.enabled, v),
    setUserDisabled: (v) => update({ userDisabled: v }, TOUR_KEYS.disabled, v),
    mark(tourId, how) {
      const completed = { ...state.completed, [tourId]: how };
      update({ completed }, TOUR_KEYS.completed, completed);
    },
  };
}

/**
 * First run only: not yet completed or dismissed, admin switch on, user switch off. An explicit start (help menu)
 * ignores progress and the user switch but never the admin kill switch.
 * @param {TourSettingsState} s @param {string} tourId @param {{ explicit?: boolean }} [o]
 */
export function shouldStartTour(s, tourId, { explicit = false } = {}) {
  if (!s.adminEnabled) return false;
  if (explicit) return true;
  return !s.userDisabled && !s.completed[tourId];
}
