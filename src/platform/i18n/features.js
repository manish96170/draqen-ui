// Wires i18n namespaces to the feature registry (F26 9.7): a feature's `i18n` field names the namespaces
// it needs; they load on route entry, never at boot (except the boot set).

/** Loaded before first paint (i18n-keys.md section 9). */
export const BOOT_NAMESPACES = Object.freeze(['common', 'shell', 'errors', 'a11y']);

/** @typedef {{ features: readonly { id: string, i18n: readonly string[] }[],
 *   routes: readonly { id: string, featureId: string }[] }} RegistryView */

/**
 * @param {RegistryView} registry @param {string} routeId
 * @param {(featureId: string) => boolean} [isEnabled] entitlement/flag check; disabled features load nothing
 * @returns {string[]} namespaces the route's feature declared
 */
export function namespacesForRoute(registry, routeId, isEnabled = () => true) {
  const route = registry.routes.find((r) => r.id === routeId);
  if (!route || !isEnabled(route.featureId)) return [];
  return [...(registry.features.find((f) => f.id === route.featureId)?.i18n ?? [])];
}

/** @param {RegistryView} registry @param {(featureId: string) => boolean} [isEnabled] @returns {string[]} sorted, unique */
export function namespacesForFeatures(registry, isEnabled = () => true) {
  const all = registry.features.filter((f) => isEnabled(f.id)).flatMap((f) => f.i18n);
  return [...new Set(all)].sort();
}

/**
 * Route entry hook for the router: loads the namespaces the route needs (plus the boot set once).
 * @param {{ load(ns: string[]): Promise<unknown> }} i18n @param {RegistryView} registry @param {string} routeId
 * @param {(featureId: string) => boolean} [isEnabled]
 */
export function loadRouteNamespaces(i18n, registry, routeId, isEnabled) {
  return i18n.load([
    ...new Set([...BOOT_NAMESPACES, ...namespacesForRoute(registry, routeId, isEnabled)]),
  ]);
}
