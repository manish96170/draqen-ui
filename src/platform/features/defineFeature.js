// defineFeature: validates and freezes a feature manifest (F26 2.2, 9.1). Pure, no React, Node-loadable.

/**
 * @typedef {{ id: string, path: string, chunk: () => Promise<unknown>, layout?: string,
 *   guard?: { atom?: string, entitlement?: string, memberTypes?: string[] },
 *   title?: (params: Record<string, string>, t: (key: string) => string) => string,
 *   prefetch?: { data?: (params: Record<string, string>, ctx: { search: string }) => unknown,
 *     chunks?: (() => unknown)[] } }} RouteDef
 * @typedef {{ id: string, labelKey: string, route: string, order: number, group: string, atom?: string }} NavItem
 * @typedef {{ id: string, labelKey: string, run: () => unknown, atom?: string }} CommandDef
 * @typedef {{ id: string, chord: string, scope?: string }} ShortcutDef
 * @typedef {{ id: string, route: string, titleKey: string, atom?: string, group?: string }} SettingsPage
 * @typedef {{
 *   id: string, dev: boolean, owner: 'shell' | null, routes: RouteDef[], navItems: NavItem[], commands: CommandDef[],
 *   shortcuts: ShortcutDef[], i18n: string[], reducers: Record<string, Function>,
 *   api: (() => Promise<unknown>) | null, settingsPages: SettingsPage[], entities: unknown[],
 *   prefetch: Record<string, unknown>
 * }} Feature
 */

const ID = /^_?[a-z][a-z0-9]*(-[a-z0-9]+)*$/;
const DOTTED = /^[a-z][\w-]*(\.[\w-]+)*$/i;
const KEY = /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*){2,4}$/;
const NS = /^[a-z][a-z0-9_]*$/;
import { RESERVED, isValidPath, ownsKey, statePrefix } from './naming.js';
export { RESERVED, isValidPath, ownsKey, statePrefix };

const LAYOUTS = ['shell', 'bare', 'customer', 'fullpage'];
const SETTINGS_GROUPS = [
  'personal',
  'issues',
  'projects',
  'features',
  'integrations',
  'administration',
];

/** @param {any} v */
const isObj = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);
/** @param {any} v */
const isFn = (v) => typeof v === 'function';
/** @param {any} v */
const isStr = (v) => typeof v === 'string' && v !== '';

/** Per item: required fields, optional fields, extra checks. Unknown keys are rejected. */
/** @type {Record<string, { req: Record<string, any>, opt: Record<string, any> }>} */
const ITEMS = {
  routes: {
    req: { id: DOTTED, path: isValidPath, chunk: isFn },
    opt: {
      layout: (/** @type {any} */ v) => LAYOUTS.includes(v),
      guard: isObj,
      prefetch: isObj,
      title: isFn,
    },
  },
  navItems: {
    req: { id: DOTTED, labelKey: KEY, route: DOTTED, order: Number.isFinite, group: isStr },
    opt: { atom: isStr },
  },
  commands: { req: { id: DOTTED, labelKey: KEY, run: isFn }, opt: { atom: isStr } },
  shortcuts: { req: { id: DOTTED, chord: isStr }, opt: { scope: isStr } },
  settingsPages: {
    req: { id: DOTTED, route: DOTTED, titleKey: KEY },
    opt: { atom: isStr, group: (/** @type {any} */ v) => SETTINGS_GROUPS.includes(v) },
  },
};

/** @param {any} rule @param {any} v */
const test = (rule, v) =>
  rule instanceof RegExp ? typeof v === 'string' && rule.test(v) : rule(v);

/** @param {any[] & { name: string }} list @param {number} i @param {{ req: Record<string, any>, opt: Record<string, any> }} spec @param {string[]} errors */
function checkItem(list, i, spec, errors) {
  const item = list[i];
  const at = `${list.name}[${i}]`;
  if (!isObj(item)) return errors.push(`${at} must be an object`);
  for (const k of Object.keys(item)) {
    if (!(k in spec.req) && !(k in spec.opt)) errors.push(`${at}: unknown key "${k}"`);
  }
  for (const [k, rule] of Object.entries(spec.req)) {
    if (!test(rule, item[k])) errors.push(`${at}.${k} is missing or invalid`);
  }
  for (const [k, rule] of Object.entries(spec.opt)) {
    if (item[k] !== undefined && !test(rule, item[k])) errors.push(`${at}.${k} is invalid`);
  }
}

/** @param {any} def @param {string} name @param {string[]} errors */
function checkList(def, name, errors) {
  const list = def[name];
  if (list === undefined) return;
  if (!Array.isArray(list)) return void errors.push(`${name} must be an array`);
  const named = Object.assign([...list], { name });
  list.forEach((/** @type {any} */ _, /** @type {number} */ i) =>
    checkItem(named, i, ITEMS[name], errors),
  );
}

/** @param {any} def @param {string[]} errors */
function checkReducers(def, errors) {
  const { reducers, id } = def;
  if (reducers === undefined) return;
  if (!isObj(reducers)) return void errors.push('reducers must be an object');
  for (const [key, fn] of Object.entries(reducers)) {
    if (!isFn(fn)) errors.push(`reducers.${key} must be a function`);
    if (RESERVED.has(key)) errors.push(`reducers.${key}: reserved name`);
    if (!ownsKey(id, key)) {
      errors.push(
        `reducers.${key}: state key must start with "${statePrefix(id)}" (then an uppercase letter or digit)`,
      );
    }
  }
}

/** @type {Record<string, (v: any) => boolean>} */
const SIMPLE = {
  dev: (/** @type {any} */ v) => typeof v === 'boolean',
  api: (/** @type {any} */ v) => v === null || isFn(v),
  entities: Array.isArray,
  prefetch: isObj,
  owner: (/** @type {any} */ v) => v === null || v === 'shell',
  i18n: (/** @type {any} */ v) =>
    Array.isArray(v) && v.every((n) => typeof n === 'string' && NS.test(n) && !RESERVED.has(n)),
};
const KNOWN = new Set([
  'id',
  'routes',
  'navItems',
  'commands',
  'shortcuts',
  'reducers',
  'settingsPages',
  ...Object.keys(SIMPLE),
]);

/** Claiming "/" or a root catch-all is the shell's job: it needs `owner: 'shell'`. */
/** @param {any} def @param {string[]} errors */
function checkRootClaim(def, errors) {
  if (def.owner === 'shell' || !Array.isArray(def.routes)) return;
  for (const r of def.routes) {
    if (r && (r.path === '/' || /^\/\*/.test(r.path))) {
      errors.push(`route "${r.id}" claims "${r.path}": only a feature with owner: 'shell' may`);
    }
  }
}

/** @param {any} def @returns {string[]} problems; empty when the definition is valid */
export function validateFeature(def) {
  if (!isObj(def)) return ['feature definition must be an object'];
  /** @type {string[]} */
  const errors = [];
  for (const k of Object.keys(def)) if (!KNOWN.has(k)) errors.push(`unknown key "${k}"`);
  if (typeof def.id !== 'string' || !ID.test(def.id))
    errors.push('id must be kebab-case (optional leading "_")');
  for (const [k, ok] of Object.entries(SIMPLE)) {
    if (def[k] !== undefined && !ok(def[k])) errors.push(`${k} is invalid`);
  }
  if (RESERVED.has(def.id)) errors.push(`id "${def.id}" is a reserved name`);
  Object.keys(ITEMS).forEach((name) => checkList(def, name, errors));
  checkRootClaim(def, errors);
  if (typeof def.id === 'string') checkReducers(def, errors);
  return errors;
}

/** @param {any} v */
const freeze = (v) => (typeof v === 'object' && v !== null ? Object.freeze(v) : v);
/** @param {any[]} [list] */
const frozenList = (list = []) => Object.freeze(list.map((o) => freeze({ ...o })));

/**
 * @param {any} def manifest literal (see Feature)
 * @returns {Readonly<Feature>} deep-frozen manifest with every field present
 * @throws {Error} listing every problem
 */
export function defineFeature(def) {
  const errors = validateFeature(def);
  if (errors.length) throw new Error(`defineFeature(${def?.id}): ${errors.join('; ')}`);
  return /** @type {Readonly<Feature>} */ (
    Object.freeze({
      id: def.id,
      dev: def.dev === true,
      owner: def.owner ?? null,
      routes: frozenList(def.routes),
      navItems: frozenList(def.navItems),
      commands: frozenList(def.commands),
      shortcuts: frozenList(def.shortcuts),
      i18n: Object.freeze([...(def.i18n ?? [])]),
      reducers: Object.freeze({ ...def.reducers }),
      api: def.api ?? null,
      settingsPages: frozenList(def.settingsPages),
      entities: Object.freeze([...(def.entities ?? [])]),
      prefetch: Object.freeze({ ...def.prefetch }),
    })
  );
}
