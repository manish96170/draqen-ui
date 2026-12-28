import { useLocale, useT } from '@/platform';
import { Chip, SimpleTable } from '@/ui-kit';
import { kindLabel, nameOf, statusLabel, typeLabel } from './fields-model.js';

const KIND_TONE = /** @type {const} */ ({ builtin: 'neutral', custom: 'accent', role: 'warning' });

/** Catalogue table; Enter or Space on a row opens the field.
 * @param {{ rows: import('./fields-model.js').FieldDef[], onOpen: (key: string) => void, selected?: string | null }} props */
export function FieldsTable({ rows, onOpen, selected }) {
  const t = useT();
  const { locale } = useLocale();
  const columns = [
    {
      id: 'name',
      header: t('admin_fields.col.name.label'),
      render: (/** @type {any} */ f) => (
        <span className="dq-fields__name">{nameOf(f, locale)}</span>
      ),
    },
    {
      id: 'key',
      header: t('admin_fields.col.key.label'),
      render: (/** @type {any} */ f) => <span className="dq-fields__code">{f.key}</span>,
    },
    {
      id: 'kind',
      header: t('admin_fields.col.kind.label'),
      render: (/** @type {any} */ f) => (
        <Chip tone={KIND_TONE[/** @type {'custom'} */ (f.kind)]} label={kindLabel(t)(f.kind)} />
      ),
    },
    {
      id: 'type',
      header: t('admin_fields.col.type.label'),
      render: (/** @type {any} */ f) => typeLabel(t, f.type),
    },
    {
      id: 'status',
      header: t('admin_fields.col.status.label'),
      render: (/** @type {any} */ f) => (
        <Chip tone={f.archived ? 'warning' : 'success'} label={statusLabel(t, f)} />
      ),
    },
  ];
  return (
    <SimpleTable
      label={t('admin_fields.table.aria')}
      columns={columns}
      rows={rows}
      getRowId={(f) => f.key}
      selectedId={selected ?? undefined}
      onRowClick={(f) => onOpen(f.key)}
    />
  );
}
