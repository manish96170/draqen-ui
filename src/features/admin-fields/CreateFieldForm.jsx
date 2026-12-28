import { useT } from '@/platform';
import { FormField, Input, Select, Textarea } from '@/ui-kit';
import { FIELD_TYPES, typeLabel } from './fields-model.js';
import { FormError } from './FormError.jsx';

export const hasOptions = (/** @type {string} */ type) =>
  type === 'select' || type === 'multiselect';

/** @param {{ form: Record<string, any>, set: (p: Record<string, any>) => void, keyText: string, error: string, onSubmit: () => void }} props */
export function CreateFieldForm({ form, set, keyText, error, onSubmit }) {
  const t = useT();
  return (
    <form
      className="dq-fields__form"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <FormField label={t('admin_fields.form.name.label')} required>
        <Input value={form.name} maxLength={120} onChange={(e) => set({ name: e.target.value })} />
      </FormField>
      <FormField
        label={t('admin_fields.form.key.label')}
        hint={t('admin_fields.form.key.hint')}
        required
      >
        <Input
          value={keyText}
          maxLength={63}
          onChange={(e) => set({ key: e.target.value, keyTouched: true })}
        />
      </FormField>
      <FormField label={t('admin_fields.form.type.label')}>
        <Select
          options={FIELD_TYPES.map((id) => ({ id, label: typeLabel(t, id) }))}
          value={form.type}
          onChange={(type) => set({ type })}
        />
      </FormField>
      {hasOptions(form.type) && (
        <FormField
          label={t('admin_fields.form.options.label')}
          hint={t('admin_fields.form.options.hint')}
        >
          <Textarea
            value={form.options}
            rows={4}
            onChange={(e) => set({ options: e.target.value })}
          />
        </FormField>
      )}
      <FormField label={t('admin_fields.form.description.label')} optional>
        <Textarea
          value={form.description}
          rows={2}
          onChange={(e) => set({ description: e.target.value })}
        />
      </FormField>
      <FormError text={error} />
    </form>
  );
}
