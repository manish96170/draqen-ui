// Sidebar model: the registry's navItems grouped in registry order, each with the path of its route.
// Pure, no React. Items whose route needs params (`:id`, `*`) cannot be linked and are left out.
import { createRegistry } from '@/platform/features/registry.js';

/** @typedef {{ id: string, labelKey: string, routeId: string, to: string, featureId: string }} NavLink */
/** @typedef {{ group: string, items: NavLink[] }} NavGroup */
/** @typedef {{ groups: NavGroup[], settingsTo: string | null, namespaces: string[],
 *   layoutDefault?: import('./Sidebar/resolve.js').Layout }} ShellNav */

/** @type {ShellNav} */
export const EMPTY_NAV = Object.freeze({ groups: [], settingsTo: null, namespaces: [] });

/** @param {string} path */
const linkable = (path) => !/[:*]/.test(path);

/**
 * @param {readonly import('@/platform/features/defineFeature.js').Feature[]} features validated manifests
 * @returns {ShellNav}
 */
export function buildNav(features) {
  const registry = createRegistry(features);
  const paths = new Map(registry.routes.map((r) => [r.id, r.path]));
  /** @type {Map<string, NavLink[]>} */
  const byGroup = new Map();
  /** @type {Set<string>} */
  const featureIds = new Set();
  for (const n of registry.navItems) {
    const to = paths.get(n.route);
    if (to === undefined || !linkable(to)) continue;
    featureIds.add(n.featureId);
    const list = byGroup.get(n.group) ?? [];
    list.push({
      id: n.id,
      labelKey: n.labelKey,
      routeId: n.route,
      to,
      featureId: n.featureId,
    });
    byGroup.set(n.group, list);
  }
  const page = registry.settingsPages.find((p) => linkable(paths.get(p.route) ?? ':'));
  const namespaces = registry.features.filter((f) => featureIds.has(f.id)).flatMap((f) => f.i18n);
  return {
    groups: [...byGroup].map(([group, items]) => ({ group, items })),
    settingsTo: page ? (paths.get(page.route) ?? null) : null,
    namespaces: [...new Set(namespaces)].sort(),
  };
}
