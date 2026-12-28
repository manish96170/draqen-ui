import { useFormat, useT } from '@/platform';
import { EmptyState, SimpleTable, Skeleton } from '@/ui-kit';
import { fieldsApi } from './api.js';
import { useQuery } from './use-query.js';

/** Usage report of a custom field (getFieldUsage): issues with a value and what references it.
 * @param {{ id: string }} props */
export function FieldUsage({ id }) {
  const t = useT();
  const fmt = useFormat();
  const q = useQuery(fieldsApi.getFieldUsage, { id });
  if (q.loading) return <Skeleton lines={3} />;
  if (q.error && !q.data)
    return <EmptyState compact tone="error" title={t('admin_fields.usage.error.body')} />;
  const { issues_with_value: issues, references = [] } = q.data;
  const count = fmt.number(issues.count);
  return (
    <section aria-label={t('admin_fields.usage.title')}>
      <h3>{t('admin_fields.usage.title')}</h3>
      <p className="dq-fields__muted">
        {issues.estimated
          ? t('admin_fields.usage.issues_estimated.body', { count: issues.count, formatted: count })
          : t('admin_fields.usage.issues.body', { count: issues.count, formatted: count })}
      </p>
      {references.length === 0 ? (
        <p className="dq-fields__muted">{t('admin_fields.usage.empty.body')}</p>
      ) : (
        <SimpleTable
          label={t('admin_fields.usage.table.aria')}
          getRowId={(r) => `${r.referrer_type}:${r.referrer_id}`}
          columns={[
            {
              id: 'name',
              header: t('admin_fields.usage.col_name.label'),
              render: (r) => r.name ?? r.referrer_id,
            },
            {
              id: 'type',
              header: t('admin_fields.usage.col_type.label'),
              render: (r) => r.referrer_type,
            },
          ]}
          rows={references}
        />
      )}
    </section>
  );
}
