// Feature registry runtime (F26 9.1): cross-feature checks and merged views. Pure, no React, Node-loadable.
import { ownsKey, statePrefix } from './defineFeature.js';

/** @typedef {import('./defineFeature.js').Feature} Feature */
/** @typedef {import("./defineFeature.js").RouteDef} RouteDef */

/** @param {string} path */
const shape = (path) => path.replace(/:[^/]+/g, ':').replace(/\*[^/]*/, '*') || '/';
/** @param {string} c */
const chordSeq = (c) => c.trim().toLowerCase().split(/\s+/);
/** @param {string} a @param {string} b */
const overlap = (a, b) => a === b || a === 'global' || b === 'global';
/** @param {string[]} a @param {string[]} b */
const isPrefix = (a, b) => a.length <= b.length && a.every((t, i) => t === b[i]);

/** @param {string[][]} entries @param {string} what @param {string[]} errors */
function dupes(entries, what, errors) {
  const seen = new Map();
  for (const [value, owner] of entries) {
    if (seen.has(value)) errors.push(`duplicate ${what} "${value}" (${seen.get(value)}, ${owner})`);
    else seen.set(value, owner);
  }
}

/** @param {readonly Feature[]} features @param {string[]} errors */
function checkRoutes(features, errors) {
  /** @type {[RouteDef, string][]} */
  const routes = features.flatMap((f) =>
    f.routes.map((r) => /** @type {[RouteDef, string]} */ ([r, f.id])),
  );
  dupes(
    routes.map(([r, o]) => [r.id, o]),
    'route id',
    errors,
  );
  dupes(
    routes.map(([r, o]) => [r.path, o]),
    'route path',
    errors,
  );
  const shapes = new Map();
  for (const [r, owner] of routes) {
    const s = shape(r.path);
    const prev = shapes.get(s);
    if (prev && prev.path !== r.path) {
      errors.push(
        `ambiguous route paths "${prev.path}" (${prev.owner}) and "${r.path}" (${owner})`,
      );
    } else shapes.set(s, { path: r.path, owner });
  }
  const ids = new Set(routes.map(([r]) => r.id));
  for (const f of features) {
    for (const n of f.navItems)
      if (!ids.has(n.route))
        errors.push(`${f.id}: navItem "${n.id}" targets unknown route "${n.route}"`);
    for (const p of f.settingsPages)
      if (!ids.has(p.route))
        errors.push(`${f.id}: settingsPage "${p.id}" targets unknown route "${p.route}"`);
  }
}

/** @param {readonly Feature[]} features @param {string[]} errors */
function checkShortcuts(features, errors) {
  const all = features.flatMap((f) => f.shortcuts.map((s) => ({ ...s, owner: f.id })));
  dupes(
    all.map((s) => [s.id, s.owner]),
    'shortcut id',
    errors,
  );
  all.forEach((a, i) => {
    for (const b of all.slice(i + 1)) {
      const [x, y] = [chordSeq(a.chord), chordSeq(b.chord)];
      if (!overlap(a.scope ?? 'global', b.scope ?? 'global')) continue;
      if (isPrefix(x, y) || isPrefix(y, x)) {
        errors.push(
          `shortcut chord conflict "${a.chord}" (${a.owner}) and "${b.chord}" (${b.owner})`,
        );
      }
    }
  });
}

/** @param {readonly Feature[]} features @param {string[]} errors */
function checkReducerKeys(features, errors) {
  const keys = features.flatMap((f) => Object.keys(f.reducers).map((k) => [k, f.id]));
  dupes(keys, 'reducer state key', errors);
  for (const [k, owner] of keys) {
    const longer = features.find(
      (f) =>
        f.id !== owner && statePrefix(f.id).length > statePrefix(owner).length && ownsKey(f.id, k),
    );
    if (longer)
      errors.push(
        `reducer key "${k}" (${owner}) is ambiguous: also matches the prefix of ${longer.id}`,
      );
  }
}

/** @param {readonly Feature[]} features @returns {string[]} every cross-feature problem, deterministic order */
export function checkFeatures(features) {
  /** @type {string[]} */
  const errors = [];
  dupes(
    features.map((f) => [f.id, f.id]),
    'feature id',
    errors,
  );
  checkRoutes(features, errors);
  dupes(
    features.flatMap((f) => f.navItems.map((n) => [n.id, f.id])),
    'navItem id',
    errors,
  );
  dupes(
    features.flatMap((f) => f.commands.map((c) => [c.id, f.id])),
    'command id',
    errors,
  );
  dupes(
    features.flatMap((f) => f.settingsPages.map((p) => [p.id, f.id])),
    'settingsPage id',
    errors,
  );
  checkShortcuts(features, errors);
  checkReducerKeys(features, errors);
  return errors;
}

/** @param {'routes'|'navItems'|'commands'|'shortcuts'|'settingsPages'} key */
const tag = (key) => (/** @type {Feature} */ f) =>
  /** @type {any[]} */ (f[key]).map((x) => ({ ...x, featureId: f.id }));
/** @param {string} a @param {string} b */
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

const injected = new WeakMap();

/**
 * Mounts a feature reducer on the platform store (`store.injectReducer(key, reducer)`).
 * @param {{ injectReducer: (key: string, reducer: Function) => void }} store
 * @param {string} key @param {Function} reducer @param {string} featureId owner
 */
export function injectReducer(store, key, reducer, featureId) {
  if (!ownsKey(featureId, key)) {
    throw new Error(
      `feature "${featureId}" cannot own state key "${key}": it must start with "${statePrefix(featureId)}"`,
    );
  }
  const done = injected.get(store) ?? injected.set(store, new Map()).get(store);
  if (done.has(key)) {
    if (done.get(key) === reducer) return;
    throw new Error(`state key "${key}" is already mounted with a different reducer`);
  }
  store.injectReducer(key, reducer);
  done.set(key, reducer);
}

/**
 * @param {readonly Feature[]} list validated manifests
 * @returns merged, frozen views; navItems sorted by group, order, id
 * @throws {Error} on any cross-feature conflict
 */
export function createRegistry(list) {
  const errors = checkFeatures(list);
  if (errors.length) throw new Error(`feature registry invalid:\n- ${errors.join('\n- ')}`);
  const features = [...list].sort((a, b) => cmp(a.id, b.id));
  const navItems = features
    .flatMap(tag('navItems'))
    .sort((a, b) => cmp(a.group, b.group) || a.order - b.order || cmp(a.id, b.id));
  return Object.freeze({
    features: Object.freeze(features),
    routes: Object.freeze(features.flatMap(tag('routes'))),
    navItems: Object.freeze(navItems),
    commands: Object.freeze(features.flatMap(tag('commands'))),
    shortcuts: Object.freeze(features.flatMap(tag('shortcuts'))),
    settingsPages: Object.freeze(features.flatMap(tag('settingsPages'))),
    i18n: Object.freeze([...new Set(features.flatMap((f) => f.i18n))].sort()),
    /** Mounts every reducer a feature declared. */
    /** @param {{ injectReducer: (key: string, reducer: Function) => void }} store @param {string} featureId */
    mountReducers(store, featureId) {
      const f = features.find((x) => x.id === featureId);
      if (!f) throw new Error(`unknown feature "${featureId}"`);
      for (const [k, r] of Object.entries(f.reducers)) injectReducer(store, k, r, f.id);
    },
  });
}
