import { useMemo, useState } from 'react';
import {
  selectSession,
  useInstallStyles,
  useLocale,
  useNamespaces,
  useSelector,
  useT,
} from '@/platform';
import {
  Banner,
  Button,
  EmptyState,
  Skeleton,
  StatusScreen,
  TabPanel,
  Tabs,
  ToastProvider,
} from '@/ui-kit';
import { ConfigMatrix } from './ConfigMatrix.jsx';
import { CreateFieldDialog } from './CreateFieldDialog.jsx';
import { FieldDrawer } from './FieldDrawer.jsx';
import { FieldsTable } from './FieldsTable.jsx';
import { FieldsToolbar } from './FieldsToolbar.jsx';
import { NO_FILTERS, filterFields, isFiltered } from './fields-model.js';
import { useFieldsList } from './use-fields-list.js';
import css from './admin-fields.css?dq';

/** @param {{ filtered: boolean, canManage: boolean }} props */
function Empty({ filtered, canManage }) {
  const t = useT();
  if (filtered)
    return (
      <EmptyState
        icon="search"
        title={t('admin_fields.empty.filtered.title')}
        description={t('admin_fields.empty.filtered.body')}
      />
    );
  return (
    <EmptyState
      icon="list"
      title={t('admin_fields.empty.title')}
      description={canManage ? t('admin_fields.empty.body') : t('admin_fields.empty.readonly.body')}
    />
  );
}

/** @param {{ d: ReturnType<typeof useFieldsList>, permissions: string[] }} props */
function CatalogueBody({ d, permissions }) {
  const { locale } = useLocale();
  const t = useT();
  const [filters, setFilters] = useState(NO_FILTERS);
  const [creating, setCreating] = useState(false);
  const [openKey, setOpenKey] = useState(/** @type {string | null} */ (null));
  const rows = useMemo(() => filterFields(d.nodes, filters, locale), [d.nodes, filters, locale]);
  const open = d.nodes.find((/** @type {any} */ f) => f.key === openKey) ?? null;
  return (
    <>
      <FieldsToolbar
        filters={filters}
        onChange={(p) => setFilters({ ...filters, ...p })}
        permissions={permissions}
        onCreate={() => setCreating(true)}
      />
      <p className="dq-fields__muted" role="status">
        {t('admin_fields.page.summary', { count: rows.length })}
      </p>
      {d.more && (
        <Banner tone="warning">
          {t('admin_fields.more.banner.body', { count: d.nodes.length })}
        </Banner>
      )}
      {rows.length === 0 ? (
        <Empty
          filtered={isFiltered(filters)}
          canManage={permissions.includes('field.definition.manage')}
        />
      ) : (
        <FieldsTable rows={rows} onOpen={setOpenKey} selected={openKey} />
      )}
      <CreateFieldDialog open={creating} onOpenChange={setCreating} onDone={d.refetch} />
      <FieldDrawer
        field={open}
        permissions={permissions}
        onClose={() => setOpenKey(null)}
        onChanged={d.refetch}
      />
    </>
  );
}

function Catalogue() {
  const t = useT();
  const { permissions } = useSelector(selectSession);
  const d = useFieldsList();
  if (d.loading) return <Skeleton lines={8} />;
  if (d.forbidden) return <StatusScreen kind="forbidden" />;
  if (d.failed)
    return (
      <EmptyState
        tone="error"
        title={t('admin_fields.error.load.title')}
        description={t('admin_fields.error.generic.body')}
        action={<Button onPress={d.refetch}>{t('admin_fields.error.retry.label')}</Button>}
      />
    );
  return <CatalogueBody d={d} permissions={permissions} />;
}

/** The `/admin/fields` page: field catalogue and configuration matrix. */
export default function AdminFieldsPage() {
  useNamespaces(['admin_fields']);
  useInstallStyles('admin-fields', css);
  const t = useT();
  const { permissions } = useSelector(selectSession);
  const [tab, setTab] = useState('catalogue');
  const tabs = [
    { id: 'catalogue', label: t('admin_fields.tab.catalogue.label') },
    ...(permissions.includes('field.config.read')
      ? [{ id: 'matrix', label: t('admin_fields.tab.matrix.label') }]
      : []),
  ];
  return (
    <ToastProvider>
      <div className="dq-fields">
        <h1 className="dq-fields__title">{t('admin_fields.page.title')}</h1>
        <Tabs items={tabs} value={tab} onChange={setTab} label={t('admin_fields.tab.aria')} />
        <TabPanel id="catalogue" value={tab}>
          <Catalogue />
        </TabPanel>
        <TabPanel id="matrix" value={tab}>
          <ConfigMatrix permissions={permissions} />
        </TabPanel>
      </div>
    </ToastProvider>
  );
}
