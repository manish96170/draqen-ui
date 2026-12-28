// Tour definitions registry. A feature owns plain data in `src/features/<id>/tour.js`; a loader here imports it
// lazily, so a feature never imports tour code and the tour code never loads until a tour starts.

/**
 * @typedef {{ id: string, target: string, titleKey: string, bodyKey: string, optional?: boolean,
 *   route?: string, shape?: 'rect' | 'pill' | 'circle', padding?: number,
 *   advanceOn?: { event: string }, when?: (ctx: any) => boolean }} TourStep
 * @typedef {{ id: string, when?: (ctx: any) => boolean, steps: TourStep[] }} TourDef
 */

export const TARGET_ID_RE = /^[a-z][a-z0-9-]*(\.[a-z][a-z0-9-]*){1,3}$/;
const TOUR_ID_RE = /^[a-z][a-z0-9-]*(\.[a-z][a-z0-9-]*)*$/;

/** @param {TourDef} def @returns {TourDef} the same definition; throws on a malformed one */
export function validateTour(def) {
  if (!def || !TOUR_ID_RE.test(def.id)) throw new Error(`tour: bad id ${def?.id}`);
  if (!Array.isArray(def.steps) || def.steps.length === 0)
    throw new Error(`tour ${def.id}: needs at least one step`);
  const seen = new Set();
  for (const s of def.steps) {
    if (!s.id || seen.has(s.id))
      throw new Error(`tour ${def.id}: duplicate or empty step id ${s.id}`);
    seen.add(s.id);
    if (!TARGET_ID_RE.test(s.target))
      throw new Error(`tour ${def.id}: target "${s.target}" is not a data-tour-id`);
    if (!s.titleKey || !s.bodyKey) throw new Error(`tour ${def.id}: step ${s.id} needs i18n keys`);
  }
  return def;
}

/** @returns {{ register(def: TourDef): void, registerLazy(id: string, load: () => Promise<{ default: TourDef }>): void,
 *   get(id: string): Promise<TourDef | null>, ids(): string[] }} */
export function createTourRegistry() {
  /** @type {Map<string, TourDef | (() => Promise<{ default: TourDef }>)>} */
  const entries = new Map();
  return {
    register(def) {
      validateTour(def);
      if (entries.has(def.id)) throw new Error(`tour ${def.id} is already registered`);
      entries.set(def.id, def);
    },
    registerLazy(id, load) {
      if (entries.has(id)) throw new Error(`tour ${id} is already registered`);
      entries.set(id, load);
    },
    async get(id) {
      const e = entries.get(id);
      if (!e) return null;
      if (typeof e !== 'function') return e;
      try {
        const def = validateTour((await e()).default);
        entries.set(id, def);
        return def;
      } catch {
        return null; // A failed chunk or a bad definition means "no tour", never a user error.
      }
    },
    ids: () => [...entries.keys()],
  };
}
