import { useState } from 'react';
import { useT } from '@/platform';
import { customersApi } from './api.js';
import { createBody, patchBody } from './customers-model.js';
import { useCustomerAction } from './use-customer-action.js';
import { useMutation } from './use-query.js';

/** Form state and submit of the create and edit dialog: `createCustomer`, or `updateCustomer` with `expected_version`.
 * @param {{ customer: import('./customers-model.js').Customer | null, onSaved: () => void, onStale?: () => unknown }} o */
export function useCustomerForm({ customer, onSaved, onStale }) {
  const t = useT();
  const create = useMutation(customersApi.createCustomer);
  const update = useMutation(customersApi.updateCustomer);
  const [form, setForm] = useState({
    name: customer?.name ?? '',
    website: customer?.website_url ?? '',
    status: customer?.status && customer.status !== 'archived' ? customer.status : 'active',
    tier: customer?.tier_id ?? '',
  });
  const [invalid, setInvalid] = useState('');
  const act = useCustomerAction(
    customer ? 'customers.edit.done.toast' : 'customers.create.done.toast',
    onSaved,
    (e) => {
      if (customer && e?.code === 'conflict') void onStale?.();
    },
  );
  const set = (/** @type {Partial<typeof form>} */ p) => setForm({ ...form, ...p });
  const body = customer ? patchBody(customer, form) : createBody(form);
  const save = (/** @type {string} */ k) =>
    customer
      ? update({
          customerId: customer.id,
          'Idempotency-Key': k,
          customerPatch: /** @type {any} */ (body),
        })
      : create({ 'Idempotency-Key': k, customerCreate: /** @type {any} */ (body) });
  const submit = async () => {
    const name = form.name.trim();
    if (!name) return setInvalid(t('customers.form.name.error'));
    setInvalid('');
    await act.submit(save, { name }, body);
  };
  return { form, set, busy: act.busy, error: invalid || act.error, submit };
}
