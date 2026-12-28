import {
  selectSession,
  useInstallStyles,
  useNamespaces,
  useRoute,
  useSearchParams,
  useSelector,
  useT,
  useLocale,
} from '@/platform';
import { Banner, Button, Chip, EmptyState, Skeleton, StatusScreen, ToastProvider } from '@/ui-kit';
import { workflowsApi } from './api.js';
import { WorkflowBody } from './WorkflowBody.jsx';
import { NoWorkflow, OpenWorkflow } from './OpenWorkflow.jsx';
import { isUuid, textOf } from './workflows-model.js';
import { useQuery } from './use-query.js';
import css from './admin-workflows.css?dq';

const TABS = ['statuses', 'transitions', 'visibility', 'gates'];

/** @param {{ id: string, permissions: string[], tab: string, setTab: (t: string) => void }} props */
function Detail({ id, permissions, tab, setTab }) {
  const t = useT();
  const { locale } = useLocale();
  const q = useQuery(workflowsApi.getWorkflow, { id, include: 'draft' });
  const w = q.data;
  if (q.loading) return <Skeleton lines={8} />;
  if (q.error?.status === 403) return <StatusScreen kind="forbidden" />;
  if (q.error?.status === 404 && !w)
    return (
      <EmptyState
        tone="error"
        title={t('admin_workflows.error.notfound.title')}
        description={t('admin_workflows.error.notfound.body')}
      />
    );
  if (!w)
    return (
      <EmptyState
        tone="error"
        title={t('admin_workflows.error.load.title')}
        description={t('admin_workflows.error.generic.body')}
        action={<Button onPress={q.refetch}>{t('admin_workflows.error.retry.label')}</Button>}
      />
    );
  const name = textOf(w.name_i18n, locale, w.name_default);
  return (
    <section className="dq-wf__detail" aria-label={name}>
      <div className="dq-wf__head">
        <h2 className="dq-wf__h2">{name}</h2>
        <Chip label={t('admin_workflows.usage.teams.label', { count: w.usage.teams ?? 0 })} />
        <Chip label={t('admin_workflows.usage.types.label', { count: w.usage.issue_types ?? 0 })} />
        <Chip label={t('admin_workflows.usage.issues.label', { count: w.usage.issues ?? 0 })} />
      </div>
      <WorkflowBody
        workflow={w}
        permissions={permissions}
        tab={tab}
        setTab={setTab}
        onChanged={q.refetch}
      />
    </section>
  );
}

/** The `/admin/workflows` page and its `/admin/statuses` alias: one workflow with statuses, transitions, status visibility and gate types. */
export default function AdminWorkflowsPage() {
  useNamespaces(['admin_workflows']);
  useInstallStyles('admin-workflows', css);
  const t = useT();
  const { permissions } = useSelector(selectSession);
  const { path } = useRoute();
  const [params, setParams] = useSearchParams();
  const asked = params.get('tab') ?? '';
  const tab = TABS.includes(asked) ? asked : 'statuses';
  const id = params.get('workflow') ?? '';
  const set = (/** @type {Record<string, string>} */ p) =>
    setParams(Object.fromEntries(Object.entries({ workflow: id, tab, ...p }).filter(([, v]) => v)));
  return (
    <ToastProvider>
      <div className="dq-wf">
        <h1 className="dq-wf__title">{t('admin_workflows.page.title')}</h1>
        {path === '/admin/statuses' && !asked && (
          <Banner tone="info">{t('admin_workflows.alias.banner.body')}</Banner>
        )}
        <OpenWorkflow key={id} current={id} onOpen={(v) => set({ workflow: v })} />
        {isUuid(id) ? (
          <Detail
            id={id.trim()}
            permissions={permissions}
            tab={tab}
            setTab={(v) => set({ tab: v })}
          />
        ) : (
          <NoWorkflow />
        )}
      </div>
    </ToastProvider>
  );
}
