import { SourceBadge } from '@/ui-kit';
import { cellKind } from './fields-model.js';

const ATTRS = ['is_visible', 'required', 'customer_visible', 'customer_editable'];

/** @param {(k: string) => string} t @param {string} attr */
const attrLabel = (t, attr) =>
  // i18n-key: admin_fields.matrix.attr.is_visible.label, admin_fields.matrix.attr.required.label, admin_fields.matrix.attr.customer_visible.label, admin_fields.matrix.attr.customer_editable.label
  t(`admin_fields.matrix.attr.${attr}.label`);

/** @param {(k: string) => string} t @param {any} value */
const valueText = (t, value) => {
  const k = cellKind(value);
  // i18n-key: admin_fields.matrix.value.yes.label, admin_fields.matrix.value.no.label, admin_fields.matrix.value.none.label
  return k === 'mode' ? String(value) : t(`admin_fields.matrix.value.${k}.label`);
};

/** @param {(k: string) => string} t @param {string} source */
const sourceText = (t, source) =>
  // i18n-key: admin_fields.matrix.source.default.label, admin_fields.matrix.source.workspace.label, admin_fields.matrix.source.team.label, admin_fields.matrix.source.issue_type.label, admin_fields.matrix.source.team_type.label
  t(`admin_fields.matrix.source.${source}.label`);

/** @param {(k: string) => string} t */
export const matrixColumns = (t) => [
  {
    id: 'name',
    header: t('admin_fields.col.name.label'),
    render: (/** @type {any} */ r) => r.name ?? r.field,
  },
  ...ATTRS.map((attr) => ({
    id: attr,
    header: attrLabel(t, attr),
    render: (/** @type {any} */ r) => {
      const c = r.cells?.[attr];
      if (!c) return null;
      const inherited = c.source === 'default' || c.source === 'workspace';
      return (
        <span className="dq-fields__actions">
          {valueText(t, c.value)}
          <SourceBadge
            source={inherited ? 'inherited' : 'overridden'}
            text={sourceText(t, c.source)}
          />
        </span>
      );
    },
  })),
];
