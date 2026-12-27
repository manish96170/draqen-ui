// The manifest names route IDs rather than paths; unclassified pages go to Administration.
import { features } from '@/features/index.generated.js';

/** @param {(key: string) => string} t @param {readonly import('../features/defineFeature.js').Feature[]} [registryFeatures] */
export function settingsPages(t, registryFeatures = features) {
  const routes = registryFeatures.flatMap((feature) => feature.routes);
  /** @type {any[]} */
  const own = [
    { id: 'preferences', path: '/preferences', label: t('prefs.page.title'), group: 'personal' },
    {
      id: 'shortcuts',
      path: '/preferences/shortcuts',
      label: t('prefs.section.shortcuts.label'),
      group: 'personal',
    },
  ];
  return own.concat(
    registryFeatures.flatMap((feature) =>
      feature.settingsPages.map((page) => {
        const route = routes.find((item) => item.id === page.route);
        return {
          ...page,
          group: page.id === 'notifications' ? 'personal' : page.group,
          path: route?.path,
          // The title key belongs to a validated feature manifest.
          // i18n-key: prefs.page.title
          label: t(page.titleKey),
          atom: page.atom ?? route?.guard?.atom,
          routeAtom: route?.guard?.atom,
          requiresAtom: true,
          entitlement: route?.guard?.entitlement,
          memberTypes: route?.guard?.memberTypes,
        };
      }),
    ),
  );
}

export const namespaces = [...new Set(features.flatMap((feature) => feature.i18n))];
