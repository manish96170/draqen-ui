import { useState } from 'react';
import { useFormat, useT } from '@/platform';
import { Button, Chip, EmptyState, SimpleTable, Skeleton, TabPanel, Tabs } from '@/ui-kit';
import { customersApi } from './api.js';
import { useQuery } from './use-query.js';

const KINDS = /** @type {const} */ (['contacts', 'domains', 'notes']);

/** @param {ReturnType<typeof useT>} t @param {string} kind @param {string} part */
const kindText = (t, kind, part) =>
  // i18n-key: customers.related.contacts.label, customers.related.domains.label, customers.related.notes.label, customers.related.contacts.empty, customers.related.domains.empty, customers.related.notes.empty
  t(`customers.related.${kind}.${part}`);

/** @param {ReturnType<typeof useT>} t @param {string} s */
const contactStatus = (t, s) =>
  // i18n-key: customers.related.state.active.label, customers.related.state.invited.label, customers.related.state.disabled.label
  t(`customers.related.state.${s}.label`);

/** @param {ReturnType<typeof useT>} t @param {ReturnType<typeof useFormat>} fmt */
function columnsOf(t, fmt) {
  const col = (/** @type {string} */ id, /** @type {(r: any) => any} */ render) => ({
    id,
    // i18n-key: customers.related.col.contact.label, customers.related.col.email.label, customers.related.col.contact_status.label, customers.related.col.domain.label, customers.related.col.verified.label, customers.related.col.note.label, customers.related.col.created.label
    header: t(`customers.related.col.${id}.label`),
    render,
  });
  return {
    contacts: [
      col('contact', (/** @type {any} */ c) => c.name || c.email),
      col('email', (/** @type {any} */ c) => c.email),
      col('contact_status', (/** @type {any} */ c) => (
        <Chip
          tone={c.status === 'active' ? 'success' : 'neutral'}
          label={contactStatus(t, c.status)}
        />
      )),
    ],
    domains: [
      col('domain', (/** @type {any} */ d) => d.domain),
      col('verified', (/** @type {any} */ d) =>
        d.verified_at ? (
          <Chip tone="success" label={t('customers.related.verified.label')} />
        ) : (
          <Chip tone="warning" label={t('customers.related.pending.label')} />
        ),
      ),
    ],
    notes: [
      col('note', (/** @type {any} */ n) => (
        <p className="dq-customers__note">{n.body?.text ?? ''}</p>
      )),
      col('created', (/** @type {any} */ n) => fmt.date(new Date(n.created_at))),
    ],
  };
}

/** @param {{ id: string, kind: 'contacts' | 'domains' | 'notes' }} props */
function Part({ id, kind }) {
  const t = useT();
  const fmt = useFormat();
  const endpoint = {
    contacts: customersApi.listContacts,
    domains: customersApi.listDomains,
    notes: customersApi.listNotes,
  }[kind];
  const q = useQuery(
    endpoint,
    kind === 'domains' ? { customerId: id } : { customerId: id, first: 50 },
  );
  if (q.loading) return <Skeleton lines={3} />;
  if (q.error && !q.data)
    return (
      <EmptyState
        compact
        tone="error"
        title={t('customers.related.error.title')}
        action={<Button onPress={q.refetch}>{t('customers.error.retry.label')}</Button>}
      />
    );
  const nodes = q.data?.nodes ?? [];
  if (nodes.length === 0)
    return <p className="dq-customers__muted">{kindText(t, kind, 'empty')}</p>;
  return (
    <>
      <SimpleTable
        label={kindText(t, kind, 'label')}
        columns={columnsOf(t, fmt)[kind]}
        rows={nodes}
      />
      {q.data?.page_info?.has_next_page && (
        <p className="dq-customers__muted">
          {t('customers.related.more.body', { count: nodes.length })}
        </p>
      )}
    </>
  );
}

/** Contacts, domains and notes of a customer, read only, one tab each. @param {{ id: string }} props */
export function CustomerRelated({ id }) {
  const t = useT();
  const [kind, setKind] = useState(/** @type {'contacts' | 'domains' | 'notes'} */ ('contacts'));
  return (
    <section aria-label={t('customers.related.title')} data-tour-id="customers.detail.related">
      <h3>{t('customers.related.title')}</h3>
      <Tabs
        label={t('customers.related.tabs.aria')}
        items={KINDS.map((k) => ({ id: k, label: kindText(t, k, 'label') }))}
        value={kind}
        onChange={(k) => setKind(/** @type {any} */ (k))}
        idBase="dq-customer-related"
      />
      {KINDS.map((k) => (
        <TabPanel key={k} id={k} value={kind} idBase="dq-customer-related">
          <Part id={id} kind={k} />
        </TabPanel>
      ))}
    </section>
  );
}
