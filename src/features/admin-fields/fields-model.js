// Pure helpers of the fields page: names, filters, key slugs and error mapping. No React.

/** @typedef {import('../../platform/api/generated/fields').FieldDef} FieldDef */

export const FIELD_TYPES = /** @type {const} */ ([
  'text',
  'number',
  'date',
  'checkbox',
  'url',
  'select',
  'multiselect',
  'user',
  'multiuser',
  'issue_ref',
  'project_ref',
  'file',
]);
export const KINDS = /** @type {const} */ (['builtin', 'custom', 'role']);
export const KEY_PATTERN = /^[a-z][a-z0-9_]{0,62}$/;

/** @param {Record<string, string> | undefined} i18n @param {string} locale @param {string} [fallback] */
export function textOf(i18n, locale, fallback = '') {
  const map = i18n ?? {};
  return map[locale] ?? map[locale.split('-')[0]] ?? map.en ?? Object.values(map)[0] ?? fallback;
}

/** @param {(key: string) => string} t @param {string} type a built-in type the catalogue has no word for shows as is */
export const typeLabel = (t, type) =>
  // i18n-key: admin_fields.type.text.label, admin_fields.type.number.label, admin_fields.type.date.label, admin_fields.type.checkbox.label, admin_fields.type.url.label, admin_fields.type.select.label
  // i18n-key: admin_fields.type.multiselect.label, admin_fields.type.user.label, admin_fields.type.multiuser.label, admin_fields.type.issue_ref.label, admin_fields.type.project_ref.label, admin_fields.type.file.label
  FIELD_TYPES.includes(/** @type {any} */ (type)) ? t(`admin_fields.type.${type}.label`) : type;

/** @param {(key: string) => string} t @returns {(kind: string) => string} */
export const kindLabel = (t) => (kind) =>
  // i18n-key: admin_fields.kind.builtin.label, admin_fields.kind.custom.label, admin_fields.kind.role.label
  t(`admin_fields.kind.${kind}.label`);

/** @param {(key: string) => string} t @param {FieldDef} f */
export const statusLabel = (t, f) =>
  f.archived ? t('admin_fields.status.archived.label') : t('admin_fields.status.active.label');

/** @param {FieldDef} f @param {string} locale */
export const nameOf = (f, locale) => textOf(f.name_i18n, locale, f.key);

/** @param {string} label @returns {string} a key slug for an option */
export const slugOf = (label) =>
  label
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .replace(/^(\d)/, '_$1')
    .slice(0, 63);

/** @typedef {{ q: string, kind: string, status: string, type: string }} Filters */
export const NO_FILTERS = /** @type {Filters} */ ({
  q: '',
  kind: 'all',
  status: 'active',
  type: 'all',
});

/** @param {FieldDef[]} nodes @param {Filters} f @param {string} locale @returns {FieldDef[]} */
export function filterFields(nodes, f, locale) {
  const q = f.q.trim().toLowerCase();
  return nodes.filter(
    (n) =>
      (f.kind === 'all' || n.kind === f.kind) &&
      (f.type === 'all' || n.type === f.type) &&
      (f.status === 'all' || (f.status === 'archived') === Boolean(n.archived)) &&
      (!q || nameOf(n, locale).toLowerCase().includes(q) || n.key.toLowerCase().includes(q)),
  );
}

/** @param {Filters} f @returns {boolean} */
export const isFiltered = (f) =>
  Boolean(f.q.trim()) || f.kind !== 'all' || f.type !== 'all' || f.status !== NO_FILTERS.status;

/** One option per non-empty line. @param {string} text @param {string} locale */
export function optionsOf(text, locale) {
  const seen = new Set();
  return text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((label) => ({ key: slugOf(label) || 'option', label_i18n: { [locale]: label } }))
    .filter((o) => !seen.has(o.key) && seen.add(o.key));
}

/** @param {any} value a matrix cell value @returns {'yes' | 'no' | 'none' | 'mode'} how the cell is worded */
export function cellKind(value) {
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  return value === null || value === undefined || value === '' ? 'none' : 'mode';
}

/** @param {(key: string, params?: Record<string, unknown>) => string} t @param {any} e a draqen error from the base query @returns {string} */
export function errorText(t, e) {
  switch (e?.code) {
    case 'version_conflict':
    case 'conflict':
      return t('admin_fields.error.conflict.body');
    case 'validation_failed':
      return t('admin_fields.error.invalid.body');
    case 'field_key_taken':
    case 'duplicate':
      return t('admin_fields.error.duplicate.body');
    default:
      return e?.status === 403
        ? t('admin_fields.error.forbidden.body')
        : t('admin_fields.error.generic.body');
  }
}

/** @param {any} nav @returns {{ id: string, key: string, name: string }[]} */
export const teamsOf = (nav) =>
  (nav?.sections ?? []).flatMap((/** @type {any} */ s) => s.teams ?? []);
