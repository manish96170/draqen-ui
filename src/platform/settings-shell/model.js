// Navigation hints only: the API remains the authority for every settings page.
import { isSettingsStaff } from '../prefs-ui/page/sections.js';
export const GROUPS = [
  'personal',
  'issues',
  'projects',
  'features',
  'integrations',
  'administration',
  'teams',
];

/** @param {any} page @param {any} session */
const permitted = (page, session) =>
  (!page.requiresAtom || !!page.atom) &&
  (!page.atom || session.permissions?.includes(page.atom)) &&
  (!page.routeAtom || session.permissions?.includes(page.routeAtom));

/** @param {{ pages: any[], session?: any, memberType?: string | null, query?: string }} options */
export function resolveSettingsNav({
  pages,
  session = {},
  memberType = session.memberType,
  query = '',
}) {
  const reduced = !isSettingsStaff(memberType);
  const needle = query.trim().toLocaleLowerCase();
  /** @type {{ id: string, entries: any[] }[]} */
  const groups = GROUPS.map((id) => ({ id, entries: [] }));
  for (const page of pages) {
    if (page.planned || !page.path || /[:*]/.test(page.path)) continue;
    if (reduced && !['preferences', 'notifications'].includes(page.id)) continue;
    if (!permitted(page, session)) continue;
    if (page.memberTypes && !page.memberTypes.includes(memberType)) continue;
    if (needle && !page.label.toLocaleLowerCase().includes(needle)) continue;
    const group = groups.find((g) => g.id === page.group) ?? groups[5];
    group.entries.push({
      ...page,
      locked: !!page.entitlement && !session.entitlements?.includes(page.entitlement),
    });
  }
  return groups.filter((group) => group.entries.length);
}
