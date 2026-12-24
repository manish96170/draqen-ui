// resolveSidebar (F26 9.8.2): server nav + workspace default + user layout -> what the sidebar shows.
// Pure and synchronous, so the shell can render from a cached nav on the first frame.
import { orderBy, orderWithLocks } from './order.js';

/** @typedef {{ id: string, locked?: boolean, hidden?: boolean, [k: string]: any }} NavItem */
/** @typedef {NavItem & { children: NavItem[] }} NavTeam */
/** @typedef {{ v?: number, locked?: string[], sidebar?: { collapsed?: boolean, width?: number, sections?: any[] }, [k: string]: any } | null | undefined} Layout */
/** @typedef {{ items: Record<string, (NavItem | NavTeam)[]>, layout_default?: Layout }} SidebarNav */
/** @typedef {{ id: string, hidden: boolean, collapsed: boolean, locked: boolean, items: NavItem[], peers: string[], teams: (NavTeam & { collapsed: boolean, children: NavItem[] })[] }} ResolvedSection */
/** @typedef {{ sections: ResolvedSection[] }} ResolvedSidebar */

/** @param {unknown} v @returns {string[]} */
const strings = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);
/** @param {Layout} layout @param {string} id */
const entry = (layout, id) => layout?.sidebar?.sections?.find((s) => s?.id === id) ?? {};
/** @param {Layout} layout @returns {string[]} */
const sectionIds = (layout) => strings(layout?.sidebar?.sections?.map((s) => s?.id));
/** @param {any} e @returns {e is NavTeam} */
const isTeam = (e) => Array.isArray(e.children);

/** Items of one list in display order, flagged hidden/locked. Locked ids are always visible and keep their place.
 * @param {NavItem[]} list @param {string[]} order @param {Set<string>} hiddenIds @param {Set<string>} locked */
function resolveItems(list, order, hiddenIds, locked) {
  const byId = new Map(list.map((i) => [i.id, i]));
  return order.map((id) => ({
    ...byId.get(id),
    locked: locked.has(id),
    hidden: !locked.has(id) && hiddenIds.has(id),
  }));
}

/** @param {{ items: NavItem[], def: any, user: any, locked: Set<string> }} a */
function flatItems({ items, def, user, locked }) {
  const ids = items.map((i) => i.id);
  const base = orderBy(ids, strings(def.items));
  const order = Array.isArray(user.items)
    ? orderWithLocks(base, strings(user.items), locked)
    : base;
  const hidden = new Set(strings(user.hidden_items ?? def.hidden_items));
  return resolveItems(items, order, hidden, locked);
}

/** @param {{ teams: NavTeam[], def: any, user: any, locked: Set<string> }} a */
function resolveTeams({ teams, def, user, locked }) {
  const byId = new Map(teams.map((t) => [t.id, t]));
  const base = orderBy(
    teams.map((/** @type {NavTeam} */ t) => t.id),
    strings(def.order),
  );
  const order = orderWithLocks(base, strings(user.order), locked);
  const state = (/** @type {any} */ src, /** @type {string} */ id) =>
    src.items && !Array.isArray(src.items) ? (src.items[id] ?? {}) : {};
  return order.map((id) => {
    const team = /** @type {NavTeam} */ (byId.get(id));
    const s = { ...state(def, id), ...state(user, id) };
    const hide = new Set(strings(s.hidden_children));
    return {
      ...team,
      collapsed: s.collapsed === true,
      children: resolveItems(
        team.children,
        team.children.map((c) => c.id),
        hide,
        locked,
      ),
    };
  });
}

/** @param {string} id @param {NavItem[]} list @param {{ def: any, user: any, locked: Set<string> }} ctx */
function resolveSection(id, list, ctx) {
  const teams = list.filter(isTeam);
  const flat = list.filter((e) => !isTeam(e));
  const hasLocked = [...flat, ...teams.flatMap((t) => [t, ...(t.children ?? [])])].some((i) =>
    ctx.locked.has(i.id),
  );
  const isLocked = ctx.locked.has(id) || hasLocked;
  const section = /** @type {any} */ ({
    id,
    locked: isLocked,
    hidden: !isLocked && (ctx.user.hidden ?? ctx.def.hidden) === true,
    collapsed: (ctx.user.collapsed ?? ctx.def.collapsed) === true,
    items: flatItems({ items: flat, ...ctx }),
    teams: resolveTeams({ teams: /** @type {NavTeam[]} */ (teams), ...ctx }),
  });
  return /** @type {ResolvedSection} */ (section);
}

/**
 * @param {SidebarNav} nav server truth: what exists (RULE-41)
 * @param {Layout} workspaceDefault workspace/role default layout; falls back to `nav.layout_default`
 * @param {Layout} userLayout the user's `shell_layout`; its `locked` list is ignored (only the default locks)
 * @returns {ResolvedSidebar}
 */
export function resolveSidebar(nav, workspaceDefault, userLayout) {
  const def = workspaceDefault ?? nav.layout_default ?? null;
  const navItems = Object.entries(nav.items ?? {}).filter(([, v]) => Array.isArray(v));
  const locked = new Set([
    ...strings(def?.locked),
    ...navItems.flatMap(([, v]) => v.filter((i) => i.locked).map((i) => i.id)),
  ]);
  const ids = navItems.map(([id]) => id);
  const base = orderBy(ids, sectionIds(def));
  const order = orderWithLocks(base, sectionIds(userLayout), locked);
  const lists = new Map(navItems);
  const sections = order.map((id) =>
    resolveSection(id, /** @type {NavItem[]} */ (lists.get(id)), {
      def: entry(def, id),
      user: entry(userLayout, id),
      locked,
    }),
  );
  return { sections: sections.map((s) => ({ ...s, peers: order })) };
}
