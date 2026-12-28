import { useState } from 'react';
import { useLocale, useT } from '@/platform';
import { fieldsApi } from './api.js';
import { hasOptions } from './CreateFieldForm.jsx';
import { KEY_PATTERN, optionsOf, slugOf } from './fields-model.js';
import { useFieldAction } from './use-field-action.js';
import { useMutation } from './use-query.js';

const EMPTY = { name: '', key: '', keyTouched: false, type: 'text', options: '', description: '' };

/** Form state and submit of the create dialog; the key follows the name until it is typed.
 * @param {{ onCreated: () => void }} o */
export function useCreateField({ onCreated }) {
  const t = useT();
  const { locale } = useLocale();
  const create = useMutation(fieldsApi.createField);
  const [form, setForm] = useState(EMPTY);
  const [problem, setProblem] = useState('');
  const act = useFieldAction('admin_fields.create.done.toast', () => {
    setForm(EMPTY);
    onCreated();
  });
  const keyText = form.keyTouched ? form.key : slugOf(form.name);
  const submit = async () => {
    if (!form.name.trim() || !KEY_PATTERN.test(keyText))
      return setProblem(t('admin_fields.create.required.error'));
    setProblem('');
    const name = form.name.trim();
    const desc = form.description.trim();
    const options = hasOptions(form.type) ? optionsOf(form.options, locale) : undefined;
    await act.submit(
      (k) =>
        create({
          'Idempotency-Key': k,
          fieldInput: {
            key: keyText,
            type: /** @type {any} */ (form.type),
            name_i18n: { [locale]: name },
            ...(desc && { description_i18n: { [locale]: desc } }),
            ...(options && { options }),
          },
        }),
      { name },
    );
  };
  return {
    form,
    set: (/** @type {Record<string, any>} */ p) => setForm({ ...form, ...p }),
    keyText,
    error: problem || act.error,
    busy: act.busy,
    submit,
  };
}
