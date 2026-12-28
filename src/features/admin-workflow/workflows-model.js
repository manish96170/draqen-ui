// Pure helpers of the workflows page: names, grouping, draft ops and error mapping. No React.

/** @typedef {import('../../platform/api/generated/workflows').Workflow} Workflow */
/** @typedef {import('../../platform/api/generated/workflows').WorkflowDoc} WorkflowDoc */
/** @typedef {import('../../platform/api/generated/workflows').Status} Status */
/** @typedef {import('../../platform/api/generated/workflows').Transition} Transition */
/** @typedef {import('../../platform/api/generated/workflows').DraftOp} DraftOp */

export const CATEGORIES = /** @type {const} */ ([
  'triage',
  'backlog',
  'unstarted',
  'started',
  'completed',
  'canceled',
]);
/** patchWorkflowDraft needs all of these at the route (x-permissions-mode: all). */
export const PATCH_ATOMS = [
  'workflow.edit',
  'workflow.transitions.edit',
  'gate.manage',
  'sla.policy.manage',
];

/** @param {string[]} permissions */
export const canPatch = (permissions) => PATCH_ATOMS.every((a) => permissions.includes(a));

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** @param {string} s */
export const isUuid = (s) => UUID.test(s.trim());

/** @param {Record<string, string> | undefined} i18n @param {string} locale @param {string} [fallback] */
export function textOf(i18n, locale, fallback = '') {
  const map = i18n ?? {};
  return map[locale] ?? map[locale.split('-')[0]] ?? map.en ?? Object.values(map)[0] ?? fallback;
}

/** The document being edited: the open draft when there is one, else the live one.
 * @param {Workflow} w @returns {WorkflowDoc} */
export const docOf = (w) => w.draft?.document ?? w.live ?? { statuses: [], transitions: [] };

/** @param {Status[]} statuses @returns {Status[]} in category order, then by sort key */
export const sortStatuses = (statuses) =>
  [...statuses].sort(
    (a, b) =>
      CATEGORIES.indexOf(a.category) - CATEGORIES.indexOf(b.category) ||
      a.sort_key.localeCompare(b.sort_key),
  );

/** @param {Status[]} statuses @param {string | null} id @param {string} locale */
export const statusName = (statuses, id, locale) => {
  const s = statuses.find((x) => x.id === id);
  return s ? textOf(s.name_i18n, locale, s.name_default) : '';
};

/** `status.update` and, when the pause changed, `status.set_sla_pause`.
 * @param {Status} s @param {{ name: string, customerLabel: string, pause: boolean }} v @param {string} locale @returns {DraftOp[]} */
export function statusOps(s, v, locale) {
  /** @type {DraftOp[]} */
  const ops = [
    {
      op: 'status.update',
      args: {
        id: s.id,
        name_i18n: { ...s.name_i18n, [locale]: v.name.trim() },
        customer_label: v.customerLabel.trim()
          ? { ...s.customer_label, [locale]: v.customerLabel.trim() }
          : null,
      },
    },
  ];
  if (v.pause !== Boolean(s.sla_pause?.enabled))
    ops.push({ op: 'status.set_sla_pause', args: { id: s.id, enabled: v.pause } });
  return ops;
}

/** @param {Transition} tr @param {boolean} enabled @returns {DraftOp} */
export const transitionOp = (tr, enabled) => ({
  op: 'transition.upsert',
  args: {
    id: tr.id,
    from_status_id: tr.from_status_id,
    to_status_id: tr.to_status_id,
    is_enabled: enabled,
  },
});

/** @param {(key: string, params?: Record<string, unknown>) => string} t @param {any} e a draqen error from the base query */
export function errorText(t, e) {
  switch (e?.code) {
    case 'version_conflict':
    case 'conflict':
    case 'draft_conflict':
      return t('admin_workflows.error.conflict.body');
    case 'validation_failed':
      return t('admin_workflows.error.invalid.body');
    default:
      return e?.status === 403
        ? t('admin_workflows.error.forbidden.body')
        : t('admin_workflows.error.generic.body');
  }
}

/** @param {any} nav @returns {{ id: string, key: string, name: string }[]} */
export const teamsOf = (nav) =>
  (nav?.sections ?? []).flatMap((/** @type {any} */ s) => s.teams ?? []);

/** @param {{ subject_type: string, member_type?: string }[]} hidden @param {string} memberType */
export const isHiddenFor = (hidden, memberType) =>
  hidden.some(
    (h) =>
      h.subject_type === 'everyone' ||
      (h.subject_type === 'member_type' && h.member_type === memberType),
  );

/** @param {{ subject_type: string, member_type?: string }[]} hidden @param {string} memberType @param {boolean} on */
export const withHidden = (hidden, memberType, on) => [
  ...hidden.filter((h) => !(h.subject_type === 'member_type' && h.member_type === memberType)),
  ...(on ? [{ subject_type: 'member_type', member_type: memberType }] : []),
];
