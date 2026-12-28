import { useState } from 'react';
import { useLocale } from '@/platform';
import { fieldsApi } from './api.js';
import { optionsOf, textOf } from './fields-model.js';
import { useFieldAction } from './use-field-action.js';
import { useMutation } from './use-query.js';

/** @param {import('./fields-model.js').FieldDef} f @param {string} locale */
const optionLines = (f, locale) =>
  (f.options ?? [])
    .filter((o) => !o.archived_at)
    .map((o) => textOf(o.label_i18n, locale, o.key))
    .join('\n');

/** Form state and submit of the edit dialog: `updateField` with `expected_version`, then `putFieldOptions` for a select.
 * @param {{ field: import('./fields-model.js').FieldDef, onSaved: () => void }} o */
export function useEditField({ field, onSaved }) {
  const { locale } = useLocale();
  const update = useMutation(fieldsApi.updateField);
  const putOptions = useMutation(fieldsApi.putFieldOptions);
  const withOptions = field.type === 'select' || field.type === 'multiselect';
  const [name, setName] = useState(textOf(field.name_i18n, locale, field.key));
  const [description, setDescription] = useState(textOf(field.description_i18n, locale));
  const [options, setOptions] = useState(optionLines(field, locale));
  const act = useFieldAction('admin_fields.edit.done.toast', onSaved);
  const save = async (/** @type {string} */ k) => {
    const id = /** @type {string} */ (field.id);
    const saved = await update({
      id,
      'Idempotency-Key': k,
      fieldPatch: {
        expected_version: field.version,
        name_i18n: { ...field.name_i18n, [locale]: name.trim() },
        description_i18n: { ...field.description_i18n, [locale]: description.trim() },
      },
    });
    if (withOptions && options !== optionLines(field, locale))
      await putOptions({
        id,
        'Idempotency-Key': `${k}-options`,
        body: { expected_version: saved.version, options: optionsOf(options, locale) },
      });
  };
  return {
    name,
    setName,
    description,
    setDescription,
    options,
    setOptions,
    withOptions,
    error: act.error,
    busy: act.busy,
    submit: () => act.submit(save, { name: name.trim() }),
  };
}
