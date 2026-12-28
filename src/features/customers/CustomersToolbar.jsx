import { useT } from '@/platform';
import { Button, PermissionGate, SearchBar, Select } from '@/ui-kit';
import { ORDERS, STATUSES } from './customers-model.js';

/** @param {ReturnType<typeof useT>} t @param {string} id */
export const statusLabel = (t, id) =>
  // i18n-key: customers.status.prospect.label, customers.status.active.label, customers.status.churned.label, customers.status.archived.label
  t(`customers.status.${id}.label`);

/** @param {ReturnType<typeof useT>} t @param {string} id */
const orderLabel = (t, id) =>
  // i18n-key: customers.order.name.label, customers.order.last_activity_at.label, customers.order.open_issue_count.label, customers.order.health_score.label, customers.order.created_at.label
  t(`customers.order.${id}.label`);

/** Search (sent to the API), status filter, sort and the create button.
 * @param {{ filters: import('./customers-model.js').Filters, onChange: (p: Partial<import('./customers-model.js').Filters>) => void,
 *   permissions: string[], onCreate: () => void }} props */
export function CustomersToolbar({ filters, onChange, permissions, onCreate }) {
  const t = useT();
  const states = [
    { id: 'live', label: t('customers.filter.live.label') },
    { id: 'all', label: t('customers.filter.all.label') },
    ...STATUSES.map((id) => ({ id, label: statusLabel(t, id) })),
  ];
  return (
    <search className="dq-customers__bar" data-tour-id="customers.list.filters">
      <div className="dq-customers__search">
        <SearchBar
          value={filters.q}
          onChange={(q) => onChange({ q })}
          label={t('customers.search.label')}
          placeholder={t('customers.search.placeholder')}
        />
      </div>
      <Select
        className="dq-customers__select"
        aria-label={t('customers.filter.status.label')}
        options={states}
        value={filters.state}
        onChange={(state) => onChange({ state })}
      />
      <Select
        className="dq-customers__select"
        aria-label={t('customers.sort.by.label')}
        options={ORDERS.map((id) => ({ id, label: orderLabel(t, id) }))}
        value={filters.orderBy}
        onChange={(orderBy) => onChange({ orderBy })}
      />
      <Select
        className="dq-customers__select"
        aria-label={t('customers.sort.dir.label')}
        options={[
          { id: 'asc', label: t('customers.sort.asc.label') },
          { id: 'desc', label: t('customers.sort.desc.label') },
        ]}
        value={filters.orderDir}
        onChange={(orderDir) => onChange({ orderDir: /** @type {'asc' | 'desc'} */ (orderDir) })}
      />
      <span className="dq-customers__spacer" />
      <PermissionGate permissions={permissions} perm="customer.create">
        <Button
          variant="primary"
          icon="plus"
          onPress={onCreate}
          data-tour-id="customers.list.create"
        >
          {t('customers.create.open.label')}
        </Button>
      </PermissionGate>
    </search>
  );
}
