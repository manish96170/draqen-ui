import { useFormat, useT } from '@/platform';
import { Banner, Chip, Drawer, EmptyState, Skeleton, StatTile } from '@/ui-kit';
import { customersApi } from './api.js';
import { CustomerActions } from './CustomerActions.jsx';
import { CustomerRelated } from './CustomerRelated.jsx';
import { FINANCIAL, customerOf, includeOf } from './customers-model.js';
import { HealthChip, money } from './CustomersTable.jsx';
import { statusLabel } from './CustomersToolbar.jsx';
import { useQuery } from './use-query.js';

/** @param {ReturnType<typeof useT>} t @param {string} id */
const tileLabel = (t, id) =>
  // i18n-key: customers.detail.open.label, customers.detail.breached.label, customers.detail.requests.label, customers.detail.closed.label
  t(`customers.detail.${id}.label`);

/** @param {{ id: string }} props */
function Summary({ id }) {
  const t = useT();
  const fmt = useFormat();
  const s = useQuery(customersApi.getCustomerSummary, { customerId: id }).data;
  if (!s) return null;
  const tiles = [
    ['open', s.open_issue_count],
    ['breached', s.breached_open_count],
    ['requests', s.open_requests],
    ['closed', s.closed_30d],
  ];
  return (
    <section className="dq-customers__stats" aria-label={t('customers.detail.stats.aria')}>
      {tiles.map(([k, n]) => (
        <StatTile
          key={String(k)}
          label={tileLabel(t, String(k))}
          value={fmt.number(Number(n ?? 0))}
        />
      ))}
    </section>
  );
}

/** @param {{ c: import('./customers-model.js').Customer, permissions: string[] }} props */
function Facts({ c, permissions }) {
  const t = useT();
  const fmt = useFormat();
  const rows = [
    [t('customers.detail.tier.label'), c.tier?.name],
    [t('customers.detail.website.label'), c.website_url],
    [t('customers.detail.plan.label'), c.contract_plan],
    [
      t('customers.detail.contract_end.label'),
      c.contract_end ? fmt.dateOnly(c.contract_end.slice(0, 10)) : null,
    ],
    permissions.includes(FINANCIAL)
      ? [t('customers.detail.arr.label'), money(fmt, c.arr_base ?? c.arr)]
      : null,
  ].filter((r) => r?.[1]);
  return (
    <dl className="dq-customers__facts">
      {rows.map((r) => (
        <div key={r?.[0]} style={{ display: 'contents' }}>
          <dt>{r?.[0]}</dt>
          <dd>{r?.[1]}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Detail drawer of one customer (getCustomer); closed while `id` is null.
 * @param {{ id: string | null, permissions: string[], onClose: () => void, onChanged: () => unknown }} props */
export function CustomerDrawer({ id, permissions, onClose, onChanged }) {
  const t = useT();
  const q = useQuery(
    customersApi.getCustomer,
    { customerId: id, include: includeOf(permissions) },
    { skip: !id },
  );
  const c = customerOf(q.data);
  const change = async () => {
    await q.refetch();
    await onChanged();
  };
  return (
    <Drawer
      open={id !== null}
      onOpenChange={(o) => !o && onClose()}
      title={c?.name ?? t('customers.page.title')}
      size="md"
      closeLabel={t('customers.detail.close.label')}
    >
      {q.loading && <Skeleton lines={5} />}
      {q.error && !c && (
        <EmptyState compact tone="error" title={t('customers.detail.error.body')} />
      )}
      {c && id && (
        <div className="dq-customers__detail">
          <Banner tone="info">{t('customers.unavailable.hint')}</Banner>
          <p className="dq-customers__muted">
            <Chip tone="neutral" label={statusLabel(t, c.status)} /> <HealthChip c={c} />
          </p>
          <Facts c={c} permissions={permissions} />
          <Summary id={id} />
          <CustomerRelated id={id} />
          <CustomerActions
            customer={c}
            permissions={permissions}
            onClose={onClose}
            onChanged={change}
            onStale={q.refetch}
          />
        </div>
      )}
    </Drawer>
  );
}
