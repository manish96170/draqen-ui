import { useT } from '@/platform';
import { Button, PermissionGate, SearchBar, Select } from '@/ui-kit';
import { FIELD_TYPES, KINDS, kindLabel, typeLabel } from './fields-model.js';

/** @param {readonly string[]} ids @param {(id: string) => string} label @param {string} all */
const optionsOf = (ids, label, all) => [
  { id: 'all', label: all },
  ...ids.map((id) => ({ id, label: label(id) })),
];

/** Search and filters of the catalogue; the filtering itself is on the client.
 * @param {{ filters: import('./fields-model.js').Filters, onChange: (p: Partial<import('./fields-model.js').Filters>) => void,
 *   permissions: string[], onCreate: () => void }} props */
export function FieldsToolbar({ filters, onChange, permissions, onCreate }) {
  const t = useT();
  const status = [
    { id: 'active', label: t('admin_fields.status.active.label') },
    { id: 'archived', label: t('admin_fields.status.archived.label') },
    { id: 'all', label: t('admin_fields.filter.all_status.label') },
  ];
  return (
    <search className="dq-fields__bar">
      <div className="dq-fields__search">
        <SearchBar
          value={filters.q}
          onChange={(q) => onChange({ q })}
          label={t('admin_fields.search.label')}
          placeholder={t('admin_fields.search.placeholder')}
        />
      </div>
      <Select
        className="dq-fields__select"
        aria-label={t('admin_fields.filter.kind.label')}
        options={optionsOf(KINDS, kindLabel(t), t('admin_fields.filter.all_kinds.label'))}
        value={filters.kind}
        onChange={(kind) => onChange({ kind })}
      />
      <Select
        className="dq-fields__select"
        aria-label={t('admin_fields.filter.type.label')}
        options={optionsOf(
          FIELD_TYPES,
          (id) => typeLabel(t, id),
          t('admin_fields.filter.all_types.label'),
        )}
        value={filters.type}
        onChange={(type) => onChange({ type })}
      />
      <Select
        className="dq-fields__select"
        aria-label={t('admin_fields.filter.status.label')}
        options={status}
        value={filters.status}
        onChange={(s) => onChange({ status: s })}
      />
      <span className="dq-fields__spacer" />
      <PermissionGate permissions={permissions} perm="field.definition.manage">
        <Button variant="primary" icon="plus" onPress={onCreate}>
          {t('admin_fields.create.open.label')}
        </Button>
      </PermissionGate>
    </search>
  );
}
