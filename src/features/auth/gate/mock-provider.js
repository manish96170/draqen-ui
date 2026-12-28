// Mock identity provider (F01-U20): an in-memory stand-in for the real auth API until F01-U21 lands.
// No storage and no network. The email picks the outcome so tests and demos can reach every screen:
// `noaccess@...` has no workspace, `admin@...` holds the admin atoms, `multi@...` is an admin in two workspaces, `customer@...` is a customer, anything else is a plain member.

/** @typedef {{ user: { id: string, email: string, name: string },
 *   workspace: { id: string, name: string } | null, workspaces?: { id: string, name: string }[], memberType: string | null,
 *   permissions: string[], entitlements: string[] }} Profile */

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const DEFAULT_EMAIL = 'member@example.test';

/** Permission atoms by mock identity; `planner` holds the cycle atoms; `fieldadmin` and `fieldreader` the field atoms; `wfadmin` and `wfreader` the workflow atoms; `relmanager` and `relreader` the version and release atoms; `custmanager` and `custreader` the customer atoms. */
const PERMISSIONS = /** @type {Record<string, string[]>} */ ({
  admin: ['workspace.admin', 'admin.access'],
  multi: ['workspace.admin', 'admin.access'],
  planner: ['cycle.read', 'cycle.manage', 'cycle.complete'],
  fieldadmin: [
    'field.definition.read',
    'field.definition.manage',
    'field.usage.read',
    'field.config.read',
    'field.config.edit',
  ],
  fieldreader: ['field.definition.read'],
  wfadmin: [
    'workflow.read',
    'workflow.edit',
    'workflow.transitions.edit',
    'workflow.publish',
    'workflow.status.visibility.manage',
    'gate.read',
    'gate.manage',
    'sla.policy.manage',
  ],
  wfreader: ['workflow.read', 'gate.read'],
  relmanager: ['version.read', 'version.manage', 'release.read', 'release.manage'],
  relreader: ['version.read', 'release.read'],
  custmanager: ['customer.read', 'customer.create', 'customer.edit', 'customer.financial.read'],
  custreader: ['customer.read'],
});

/** @param {string} email @returns {Profile} */
export function profileOf(email) {
  const name = email.split('@')[0];
  const user = { id: `usr_${name}`, email, name };
  if (name === 'noaccess')
    return { user, workspace: null, memberType: null, permissions: [], entitlements: [] };
  return {
    user,
    workspace: { id: 'wsp_demo', name: 'Demo workspace' },
    workspaces:
      name === 'multi'
        ? [
            { id: 'wsp_demo', name: 'Demo workspace' },
            { id: 'wsp_second', name: 'Second workspace' },
          ]
        : [{ id: 'wsp_demo', name: 'Demo workspace' }],
    memberType: name === 'customer' ? 'customer' : name === 'admin' ? 'admin' : 'member',
    permissions: PERMISSIONS[name] ?? [],
    entitlements: [],
  };
}

/** @param {string} email */
export const isEmail = (email) => EMAIL.test(email.trim());

/** @returns {ReturnType<typeof create>} */
export const createMockProvider = () => create();

function create() {
  /** @type {string | null} */
  let email = null;
  let issued = 0;
  /** @type {string | null} */
  let token = null;
  return {
    /** @param {string} value @returns {Promise<Profile | null>} null when the email is not valid */
    async signIn(value) {
      if (!isEmail(value)) return null;
      email = value.trim().toLowerCase();
      token = null;
      return profileOf(email);
    },
    async signOut() {
      email = null;
      token = null;
    },
    /** Who is signed in. An opaque host token adopts the default member; in dev, test and e2e builds `mock:<email>` adopts that identity (a production build treats it as opaque). @param {string} [hostToken] @returns {Promise<Profile | null>} */
    async me(hostToken) {
      if (import.meta.env.DEV && hostToken?.startsWith('mock:') && isEmail(hostToken.slice(5)))
        return profileOf(hostToken.slice(5));
      if (hostToken) return profileOf(DEFAULT_EMAIL);
      return email ? profileOf(email) : null;
    },
    /** Short-lived bearer token; a forced refresh issues a new one. @param {{ forceRefresh?: boolean }} [o] @returns {Promise<string | null>} */
    async getToken({ forceRefresh = false } = {}) {
      if (!email) return null;
      if (forceRefresh || !token) token = `mock-token-${(issued += 1)}`;
      return token;
    },
  };
}
