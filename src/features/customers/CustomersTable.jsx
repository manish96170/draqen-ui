import { useFormat, useT } from '@/platform';
import { Avatar, Chip, SimpleTable } from '@/ui-kit';
import { FINANCIAL, healthTone } from './customers-model.js';
import { statusLabel } from './CustomersToolbar.jsx';

const STATUS_TONE = /** @type {const} */ ({
  prospect: 'neutral',
  active: 'success',
  churned: 'warning',
  archived: 'neutral',
});

/** @param {ReturnType<typeof useT>} t @param {string} band */
export const bandLabel = (t, band) =>
  // i18n-key: customers.health.good.label, customers.health.watch.label, customers.health.at_risk.label
  t(`customers.health.${band}.label`);

/** @param {{ c: import('./customers-model.js').Customer }} props */
export function HealthChip({ c }) {
  const t = useT();
  if (!c.health_band)
    return <span className="dq-customers__muted">{t('customers.health.none.label')}</span>;
  return (
    <Chip
      tone={healthTone(c.health_band)}
      label={`${c.health_score ?? ''} ${bandLabel(t, c.health_band)}`.trim()}
    />
  );
}

/** @param {ReturnType<typeof useFormat>} fmt @param {import('./customers-model.js').Customer['arr']} m */
export const money = (fmt, m) => (m ? fmt.currency(m.cents / 100, m.currency) : '');

/** @param {ReturnType<typeof useT>} t @param {ReturnType<typeof useFormat>} fmt @param {boolean} financial */
function columnsOf(t, fmt, financial) {
  /** @type {any[]} */
  const cols = [
    {
      id: 'name',
      header: t('customers.col.name.label'),
      render: (/** @type {any} */ c) => (
        <span className="dq-customers__bar">
          <Avatar name={c.name} id={c.id} size={22} decorative />
          <span className="dq-customers__name">{c.name}</span>
        </span>
      ),
    },
    {
      id: 'status',
      header: t('customers.col.status.label'),
      render: (/** @type {any} */ c) => (
        <Chip
          tone={STATUS_TONE[/** @type {'active'} */ (c.status)]}
          label={statusLabel(t, c.status)}
        />
      ),
    },
    {
      id: 'tier',
      header: t('customers.col.tier.label'),
      render: (/** @type {any} */ c) => c.tier?.name ?? '',
    },
    {
      id: 'open',
      header: t('customers.col.open.label'),
      align: /** @type {const} */ ('end'),
      render: (/** @type {any} */ c) => fmt.number(c.open_issue_count ?? 0),
    },
    {
      id: 'health',
      header: t('customers.col.health.label'),
      render: (/** @type {any} */ c) => <HealthChip c={c} />,
    },
    {
      id: 'last',
      header: t('customers.col.last.label'),
      render: (/** @type {any} */ c) =>
        c.last_activity_at
          ? fmt.date(new Date(c.last_activity_at))
          : t('customers.col.no_activity.label'),
    },
  ];
  if (financial)
    cols.push({
      id: 'arr',
      header: t('customers.col.arr.label'),
      align: 'end',
      render: (/** @type {any} */ c) => money(fmt, c.arr_base ?? c.arr),
    });
  return cols;
}

/** Customers table; Enter or Space on a row opens the customer.
 * @param {{ rows: import('./customers-model.js').Customer[], permissions: string[], onOpen: (id: string) => void, selected?: string | null }} props */
export function CustomersTable({ rows, permissions, onOpen, selected }) {
  const t = useT();
  const fmt = useFormat();
  return (
    <div data-tour-id="customers.list.table">
      <SimpleTable
        label={t('customers.table.aria')}
        columns={columnsOf(t, fmt, permissions.includes(FINANCIAL))}
        rows={rows}
        onRowClick={(c) => onOpen(c.id)}
        selectedId={selected ?? undefined}
      />
    </div>
  );
}
