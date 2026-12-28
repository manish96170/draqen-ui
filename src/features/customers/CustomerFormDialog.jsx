import { useMemo } from 'react';
import { useT } from '@/platform';
import { Button, Dialog, FormField, Input, Select } from '@/ui-kit';
import { customersApi } from './api.js';
import { WRITABLE_STATUSES } from './customers-model.js';
import { statusLabel } from './CustomersToolbar.jsx';
import { FormError } from './FormError.jsx';
import { useCustomerForm } from './use-customer-form.js';
import { useQuery } from './use-query.js';

/** @param {{ form: ReturnType<typeof useCustomerForm>['form'], set: ReturnType<typeof useCustomerForm>['set'] }} props */
function CustomerFields({ form, set }) {
  const t = useT();
  const tiers = useQuery(customersApi.listTiers, {});
  const options = useMemo(
    () => [
      { id: '', label: t('customers.form.tier.default.label') },
      ...(tiers.data?.nodes ?? []).map((/** @type {any} */ x) => ({ id: x.id, label: x.name })),
    ],
    [tiers.data, t],
  );
  return (
    <>
      <FormField label={t('customers.form.name.label')} required>
        <Input value={form.name} maxLength={200} onChange={(e) => set({ name: e.target.value })} />
      </FormField>
      <FormField label={t('customers.form.website.label')} optional>
        <Input type="url" value={form.website} onChange={(e) => set({ website: e.target.value })} />
      </FormField>
      <FormField label={t('customers.form.status.label')}>
        <Select
          options={WRITABLE_STATUSES.map((id) => ({ id, label: statusLabel(t, id) }))}
          value={form.status}
          onChange={(status) => set({ status: /** @type {any} */ (status) })}
        />
      </FormField>
      <FormField label={t('customers.form.tier.label')}>
        <Select options={options} value={form.tier} onChange={(tier) => set({ tier })} />
      </FormField>
    </>
  );
}

/** Create (no `customer`) or edit form. Mounted only while open, so it starts from the current customer.
 * @param {{ customer: import('./customers-model.js').Customer | null, onClose: () => void, onDone: () => unknown, onStale?: () => unknown }} props */
export function CustomerFormDialog({ customer, onClose, onDone, onStale }) {
  const t = useT();
  const f = useCustomerForm({
    customer,
    onStale,
    onSaved: () => {
      onClose();
      void onDone();
    },
  });
  return (
    <Dialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={customer ? t('customers.edit.title') : t('customers.create.title')}
      dismissible={!f.busy}
      closeLabel={t('customers.dialog.cancel.label')}
      footer={
        <>
          <Button onPress={onClose} isDisabled={f.busy}>
            {t('customers.dialog.cancel.label')}
          </Button>
          <Button variant="primary" loading={f.busy} onPress={f.submit}>
            {customer ? t('customers.edit.submit.label') : t('customers.create.submit.label')}
          </Button>
        </>
      }
    >
      <form
        className="dq-customers__form"
        onSubmit={(e) => {
          e.preventDefault();
          void f.submit();
        }}
      >
        <CustomerFields form={f.form} set={f.set} />
        <FormError text={f.error} />
      </form>
    </Dialog>
  );
}
