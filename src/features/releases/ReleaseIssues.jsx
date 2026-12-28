import { useState } from 'react';
import { useT } from '@/platform';
import { Button, Chip, EmptyState, SimpleTable, Skeleton, Tabs, TabPanel } from '@/ui-kit';
import { versionsApi } from './api.js';
import { useQuery } from './use-query.js';

const KINDS = /** @type {const} */ (['fix', 'affects']);

/** @param {ReturnType<typeof useT>} t @param {'fix' | 'affects'} kind @param {'aria' | 'label'} part */
const scopeText = (t, kind, part) =>
  // i18n-key: releases.issues.fix.aria, releases.issues.fix.label, releases.issues.affects.aria, releases.issues.affects.label
  t(`releases.issues.${kind}.${part}`);

/** @param {ReturnType<typeof useT>} t @param {string} c */
const categoryLabel = (t, c) =>
  // i18n-key: releases.issues.category.backlog.label, releases.issues.category.unstarted.label, releases.issues.category.in_progress.label, releases.issues.category.completed.label, releases.issues.category.canceled.label, releases.issues.category.triage.label
  t(`releases.issues.category.${c}.label`);

/** @param {{ id: string, kind: 'fix' | 'affects' }} props */
function Scope({ id, kind }) {
  const t = useT();
  const q = useQuery(versionsApi.listVersionIssues, { id, kind, first: 50 });
  const columns = [
    {
      id: 'identifier',
      header: t('releases.issues.col.key.label'),
      render: (/** @type {any} */ i) => i.identifier,
    },
    {
      id: 'title',
      header: t('releases.issues.col.title.label'),
      render: (/** @type {any} */ i) => i.title,
    },
    {
      id: 'status',
      header: t('releases.issues.col.status.label'),
      render: (/** @type {any} */ i) => (
        <Chip
          tone={i.status_category === 'completed' ? 'success' : 'neutral'}
          label={categoryLabel(t, i.status_category)}
        />
      ),
    },
  ];
  if (q.loading) return <Skeleton lines={3} />;
  if (q.error && !q.data)
    return (
      <EmptyState
        compact
        tone="error"
        title={t('releases.issues.error.title')}
        action={<Button onPress={q.refetch}>{t('releases.error.retry.label')}</Button>}
      />
    );
  const nodes = q.data?.nodes ?? [];
  if (nodes.length === 0)
    return <p className="dq-releases__muted">{t('releases.issues.empty.body')}</p>;
  return (
    <>
      <SimpleTable label={scopeText(t, kind, 'aria')} columns={columns} rows={nodes} />
      {(q.data?.hidden_count ?? 0) > 0 && (
        <p className="dq-releases__muted">
          {t('releases.issues.hidden.body', { count: q.data.hidden_count })}
        </p>
      )}
      {q.data?.page_info?.has_next_page && (
        <p className="dq-releases__muted">
          {t('releases.issues.more.body', { count: nodes.length })}
        </p>
      )}
    </>
  );
}

/** Fix and affects scope of a release (listVersionIssues), one tab each. @param {{ id: string }} props */
export function ReleaseIssues({ id }) {
  const t = useT();
  const [kind, setKind] = useState(/** @type {'fix' | 'affects'} */ ('fix'));
  return (
    <section aria-label={t('releases.issues.title')} data-tour-id="releases.detail.issues">
      <h3>{t('releases.issues.title')}</h3>
      <Tabs
        label={t('releases.issues.tabs.aria')}
        items={KINDS.map((k) => ({ id: k, label: scopeText(t, k, 'label') }))}
        value={kind}
        onChange={(k) => setKind(/** @type {any} */ (k))}
        idBase="dq-release-scope"
      />
      {KINDS.map((k) => (
        <TabPanel key={k} id={k} value={kind} idBase="dq-release-scope">
          <Scope id={id} kind={k} />
        </TabPanel>
      ))}
    </section>
  );
}
