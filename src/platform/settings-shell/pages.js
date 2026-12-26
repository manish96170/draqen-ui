// The manifest names route IDs rather than paths; unclassified pages go to Administration.
import { features } from '@/features/index.generated.js';

/** @param {(key: string) => string} t */
export function settingsPages(t) {
  /** @type {any[]} */
  const own = [
    { id: 'preferences', path: '/preferences', label: t('prefs.page.title'), group: 'personal' },
    {
      id: 'notifications',
      path: '/preferences/notifications',
      label: t('prefs.section.notifications.label'),
      group: 'personal',
    },
    {
      id: 'shortcuts',
      path: '/preferences/shortcuts',
      label: t('prefs.section.shortcuts.label'),
      group: 'personal',
    },
  ];
  return own.concat(
    features.flatMap((feature) =>
      feature.settingsPages.map((page) => {
        const route = feature.routes.find((item) => item.id === page.route);
        return {
          ...page,
          path: route?.path,
          // The title key belongs to a validated feature manifest.
          // i18n-key: prefs.page.title
          label: t(page.titleKey),
          atom: page.atom ?? route?.guard?.atom,
          entitlement: route?.guard?.entitlement,
          memberTypes: route?.guard?.memberTypes,
        };
      }),
    ),
  );
}

export const namespaces = [...new Set(features.flatMap((feature) => feature.i18n))];
