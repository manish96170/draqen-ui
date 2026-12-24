// 30 fixtures for resolveSidebar. `ids` is what the resolved sidebar must show per section, as `section: [ids]`
// (a `!` suffix marks a hidden item, a `*` suffix a locked one).
/** @typedef {any} A */
/** @param {string} id @param {A} [extra] */
const item = (id, extra = {}) => ({ id, ...extra });
/** @param {string} id @param {A} [extra] */
const sec = (id, extra = {}) => ({ id, ...extra });
/** @param {A} items @param {A} [layout_default] */
const nav = (items, layout_default) => ({ items, layout_default });
const P = () => [item('inbox'), item('my_issues'), item('drafts')];
const W = () => [item('projects'), item('views'), item('roadmap')];
/** @param {string} id @param {string[]} [kids] */
const team = (id, kids = ['issues', 'cycles', 'views']) => ({
  id,
  children: kids.map((k) => item(k)),
});

/** @type {A[]} */
export const FIXTURES = [
  {
    name: 'server order without layouts',
    nav: nav({ personal: P(), workspace: W() }),
    expect: {
      personal: ['inbox', 'my_issues', 'drafts'],
      workspace: ['projects', 'views', 'roadmap'],
    },
  },
  {
    name: 'null layouts',
    nav: nav({ personal: P() }),
    def: null,
    user: null,
    expect: { personal: ['inbox', 'my_issues', 'drafts'] },
  },
  { name: 'empty nav', nav: nav({}), expect: {} },
  {
    name: 'workspace default order wins over server order',
    nav: nav({ personal: P() }),
    def: { sidebar: { sections: [sec('personal', { items: ['drafts', 'inbox'] })] } },
    expect: { personal: ['drafts', 'inbox', 'my_issues'] },
  },
  {
    name: 'nav.layout_default used when no workspaceDefault',
    nav: nav(
      { personal: P() },
      { sidebar: { sections: [sec('personal', { items: ['my_issues'] })] } },
    ),
    expect: { personal: ['my_issues', 'inbox', 'drafts'] },
  },
  {
    name: 'user order wins over default',
    nav: nav({ personal: P() }),
    def: { sidebar: { sections: [sec('personal', { items: ['drafts'] })] } },
    user: { sidebar: { sections: [sec('personal', { items: ['my_issues', 'inbox', 'drafts'] })] } },
    expect: { personal: ['my_issues', 'inbox', 'drafts'] },
  },
  {
    name: 'unknown ids in user layout are dropped',
    nav: nav({ personal: P() }),
    user: { sidebar: { sections: [sec('personal', { items: ['ghost', 'drafts'] })] } },
    expect: { personal: ['drafts', 'inbox', 'my_issues'] },
  },
  {
    name: 'unknown ids in default are dropped',
    nav: nav({ personal: P() }),
    def: { sidebar: { sections: [sec('personal', { items: ['ghost'] })] } },
    expect: { personal: ['inbox', 'my_issues', 'drafts'] },
  },
  {
    name: 'unknown section in layout is ignored',
    nav: nav({ personal: P() }),
    user: { sidebar: { sections: [sec('nope', { items: ['x'] })] } },
    expect: { personal: ['inbox', 'my_issues', 'drafts'] },
  },
  {
    name: 'new nav items append at the end of their section',
    nav: nav({ personal: [...P(), item('fresh')] }),
    user: { sidebar: { sections: [sec('personal', { items: ['drafts', 'inbox', 'my_issues'] })] } },
    expect: { personal: ['drafts', 'inbox', 'my_issues', 'fresh'] },
  },
  {
    name: 'user hides an item',
    nav: nav({ personal: P() }),
    user: { sidebar: { sections: [sec('personal', { hidden_items: ['drafts'] })] } },
    expect: { personal: ['inbox', 'my_issues', 'drafts!'] },
  },
  {
    name: 'default hides an item',
    nav: nav({ personal: P() }),
    def: { sidebar: { sections: [sec('personal', { hidden_items: ['inbox'] })] } },
    expect: { personal: ['inbox!', 'my_issues', 'drafts'] },
  },
  {
    name: 'user hidden list replaces the default one',
    nav: nav({ personal: P() }),
    def: { sidebar: { sections: [sec('personal', { hidden_items: ['inbox'] })] } },
    user: { sidebar: { sections: [sec('personal', { hidden_items: [] })] } },
    expect: { personal: ['inbox', 'my_issues', 'drafts'] },
  },
  {
    name: 'locked id in default cannot be hidden by user',
    nav: nav({ personal: P() }),
    def: { locked: ['inbox'] },
    user: { sidebar: { sections: [sec('personal', { hidden_items: ['inbox'] })] } },
    expect: { personal: ['inbox*', 'my_issues', 'drafts'] },
  },
  {
    name: 'locked flag on the nav item locks it',
    nav: nav({ personal: [item('inbox', { locked: true }), item('my_issues'), item('drafts')] }),
    user: { sidebar: { sections: [sec('personal', { hidden_items: ['inbox'] })] } },
    expect: { personal: ['inbox*', 'my_issues', 'drafts'] },
  },
  {
    name: 'locked item keeps its default position when user moves others',
    nav: nav({ personal: P() }),
    def: { locked: ['inbox'] },
    user: { sidebar: { sections: [sec('personal', { items: ['drafts', 'my_issues', 'inbox'] })] } },
    expect: { personal: ['inbox*', 'drafts', 'my_issues'] },
  },
  {
    name: 'user cannot move a locked item to the end',
    nav: nav({ personal: P() }),
    def: { locked: ['my_issues'] },
    user: { sidebar: { sections: [sec('personal', { items: ['inbox', 'drafts', 'my_issues'] })] } },
    expect: { personal: ['inbox', 'my_issues*', 'drafts'] },
  },
  {
    name: 'locked in the middle of the default order',
    nav: nav({ personal: P() }),
    def: {
      locked: ['my_issues'],
      sidebar: { sections: [sec('personal', { items: ['inbox', 'my_issues', 'drafts'] })] },
    },
    user: { sidebar: { sections: [sec('personal', { items: ['drafts', 'inbox'] })] } },
    expect: { personal: ['drafts', 'my_issues*', 'inbox'] },
  },
  {
    name: 'user locked list is ignored',
    nav: nav({ personal: P() }),
    user: {
      locked: ['inbox'],
      sidebar: { sections: [sec('personal', { hidden_items: ['inbox'] })] },
    },
    expect: { personal: ['inbox!', 'my_issues', 'drafts'] },
  },
  {
    name: 'locked id not in nav is ignored',
    nav: nav({ personal: P() }),
    def: { locked: ['ghost'] },
    expect: { personal: ['inbox', 'my_issues', 'drafts'] },
  },
  {
    name: 'section order from user layout',
    nav: nav({ personal: P(), workspace: W() }),
    user: { sidebar: { sections: [sec('workspace'), sec('personal')] } },
    expectOrder: ['workspace', 'personal'],
  },
  {
    name: 'section order from default layout',
    nav: nav({ personal: P(), workspace: W() }),
    def: { sidebar: { sections: [sec('workspace')] } },
    expectOrder: ['workspace', 'personal'],
  },
  {
    name: 'locked section keeps its position',
    nav: nav({ personal: P(), workspace: W(), admin: [item('members')] }),
    def: { locked: ['personal'] },
    user: { sidebar: { sections: [sec('admin'), sec('workspace'), sec('personal')] } },
    expectOrder: ['personal', 'admin', 'workspace'],
  },
  {
    name: 'user hides a section',
    nav: nav({ personal: P(), workspace: W() }),
    user: { sidebar: { sections: [sec('workspace', { hidden: true })] } },
    expectHidden: ['workspace'],
  },
  {
    name: 'locked section cannot be hidden',
    nav: nav({ personal: P() }),
    def: { locked: ['personal'] },
    user: { sidebar: { sections: [sec('personal', { hidden: true })] } },
    expectHidden: [],
  },
  {
    name: 'section collapsed from user, default fallback',
    nav: nav({ personal: P(), workspace: W() }),
    def: { sidebar: { sections: [sec('workspace', { collapsed: true })] } },
    user: { sidebar: { sections: [sec('personal', { collapsed: true })] } },
    expectCollapsed: ['personal', 'workspace'],
  },
  {
    name: 'teams ordered by user order[] then default',
    nav: nav({ teams: [team('a'), team('b'), team('c')] }),
    def: { sidebar: { sections: [sec('teams', { order: ['c'] })] } },
    user: { sidebar: { sections: [sec('teams', { order: ['b'] })] } },
    expectTeams: ['b', 'c', 'a'],
  },
  {
    name: 'team collapsed and hidden_children from user',
    nav: nav({ teams: [team('a')] }),
    user: {
      sidebar: {
        sections: [
          sec('teams', { items: { a: { collapsed: true, hidden_children: ['cycles'] } } }),
        ],
      },
    },
    expectTeams: ['a'],
    expectTeamChildren: { a: ['issues', 'cycles!', 'views'] },
    expectTeamCollapsed: ['a'],
  },
  {
    name: 'team state falls back to default',
    nav: nav({ teams: [team('a')] }),
    def: {
      sidebar: { sections: [sec('teams', { items: { a: { hidden_children: ['views'] } } })] },
    },
    expectTeams: ['a'],
    expectTeamChildren: { a: ['issues', 'cycles', 'views!'] },
  },
  {
    name: 'malformed layout pieces are tolerated',
    nav: nav({ personal: P() }),
    user: {
      sidebar: {
        sections: [null, 'x', sec('personal', { items: 'nope', hidden_items: [1, 'drafts'] })],
      },
    },
    expect: { personal: ['inbox', 'my_issues', 'drafts!'] },
  },
];
