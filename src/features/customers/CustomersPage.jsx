import { useState } from 'react';
import { selectSession, useInstallStyles, useNamespaces, useSelector, useT } from '@/platform';
import { Banner, Button, EmptyState, Skeleton, StatusScreen, ToastProvider } from '@/ui-kit';
import { CustomerDrawer } from './CustomerDrawer.jsx';
import { CustomerFormDialog } from './CustomerFormDialog.jsx';
import { CustomersTable } from './CustomersTable.jsx';
import { CustomersToolbar } from './CustomersToolbar.jsx';
import { NO_FILTERS, isFiltered, visibleRows } from './customers-model.js';
import { useCustomersList } from './use-customers-list.js';
import css from './customers.css?dq';

/** @param {{ filtered: boolean, canCreate: boolean }} props */
function Empty({ filtered, canCreate }) {
  const t = useT();
  if (filtered)
    return (
      <EmptyState
        icon="search"
        title={t('customers.empty.filtered.title')}
        description={t('customers.empty.filtered.body')}
      />
    );
  return (
    <EmptyState
      icon="building"
      title={t('customers.empty.title')}
      description={canCreate ? t('customers.empty.body') : t('customers.empty.readonly.body')}
    />
  );
}

/** @param {{ d: ReturnType<typeof useCustomersList>, filters: import('./customers-model.js').Filters, permissions: string[] }} props */
function Results({ d, filters, permissions }) {
  const t = useT();
  const [openId, setOpenId] = useState(/** @type {string | null} */ (null));
  const rows = visibleRows(d.nodes, filters);
  return (
    <>
      <p className="dq-customers__muted" role="status">
        {t('customers.page.summary', { count: d.total ?? rows.length })}
      </p>
      {rows.length === 0 ? (
        <Empty filtered={isFiltered(filters)} canCreate={permissions.includes('customer.create')} />
      ) : (
        <CustomersTable
          rows={rows}
          permissions={permissions}
          onOpen={setOpenId}
          selected={openId}
        />
      )}
      {d.more && (
        <div className="dq-customers__more">
          <Button onPress={d.loadMore} loading={d.paging.busy} data-tour-id="customers.list.more">
            {t('customers.more.load.label')}
          </Button>
          {d.paging.failed && (
            <span role="alert" className="dq-customers__muted">
              {t('customers.error.more.body')}
            </span>
          )}
        </div>
      )}
      <CustomerDrawer
        id={openId}
        permissions={permissions}
        onClose={() => setOpenId(null)}
        onChanged={d.refetch}
      />
    </>
  );
}

function Body() {
  const t = useT();
  const { permissions } = useSelector(selectSession);
  const [filters, setFilters] = useState(NO_FILTERS);
  const [creating, setCreating] = useState(false);
  const d = useCustomersList(filters, permissions);
  const toolbar = (
    <CustomersToolbar
      filters={filters}
      onChange={(p) => setFilters({ ...filters, ...p })}
      permissions={permissions}
      onCreate={() => setCreating(true)}
    />
  );
  let main;
  if (d.forbidden) main = <StatusScreen kind="forbidden" />;
  else if (d.failed)
    main = (
      <EmptyState
        tone="error"
        title={t('customers.error.load.title')}
        description={t('customers.error.generic.body')}
        action={<Button onPress={d.refetch}>{t('customers.error.retry.label')}</Button>}
      />
    );
  else if (d.loading) main = <Skeleton lines={8} />;
  else main = <Results d={d} filters={filters} permissions={permissions} />;
  return (
    <>
      {!d.forbidden && toolbar}
      {!d.forbidden && (
        <Banner tone="info" title={t('customers.unavailable.banner.title')}>
          {t('customers.unavailable.banner.body')}
        </Banner>
      )}
      {main}
      {creating && (
        <CustomerFormDialog customer={null} onClose={() => setCreating(false)} onDone={d.refetch} />
      )}
    </>
  );
}

/** The `/customers` page: customer organisations with search, filters, paging, create, edit and archive. */
export default function CustomersPage() {
  useNamespaces(['customers']);
  useInstallStyles('customers', css);
  const t = useT();
  return (
    <ToastProvider>
      <div className="dq-customers">
        <h1 className="dq-customers__title">{t('customers.page.title')}</h1>
        <Body />
      </div>
    </ToastProvider>
  );
}
