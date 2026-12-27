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

/** @param {unknown} value */
const isAtom = (value) => typeof value === 'string' && value.trim().length > 0;
/** @param {unknown} values @param {unknown} value */
function contains(values, value) {
  if (!isAtom(value) || !Array.isArray(values)) return false;
  for (let i = 0; i < values.length; i++) if (typeof values[i] !== 'string') return false;
  return Array.prototype.includes.call(values, value);
}
/** @param {unknown} atom @param {unknown} permissions */
const allowed = (atom, permissions) => atom === undefined || contains(permissions, atom);
/** @param {any} page @param {any} session */
const permitted = (page, session) =>
  (!page.requiresAtom || isAtom(page.atom)) &&
  allowed(page.atom, session.permissions) &&
  allowed(page.routeAtom, session.permissions);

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
    if (page.memberTypes !== undefined && !contains(page.memberTypes, memberType)) continue;
    if (needle && !page.label.toLocaleLowerCase().includes(needle)) continue;
    const group = groups.find((g) => g.id === page.group) ?? groups[5];
    group.entries.push({
      ...page,
      locked: page.entitlement !== undefined && !contains(session.entitlements, page.entitlement),
    });
  }
  return groups.filter((group) => group.entries.length);
}
