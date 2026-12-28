import { useT } from '@/platform';
import { Button, Dialog, FormField, Input, Textarea } from '@/ui-kit';
import { FormError } from './FormError.jsx';
import { useEditField } from './use-edit-field.js';

/** Edit of a custom field: name, description and, for selects, the options. Mounted only while open, so the form
 * starts from the current field.
 * @param {{ field: import('./fields-model.js').FieldDef, onClose: () => void, onDone: () => unknown }} props */
export function EditFieldDialog({ field, onClose, onDone }) {
  const t = useT();
  const e = useEditField({
    field,
    onSaved: () => {
      onClose();
      void onDone();
    },
  });
  return (
    <Dialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('admin_fields.edit.title')}
      dismissible={!e.busy}
      closeLabel={t('admin_fields.dialog.cancel.label')}
      footer={
        <>
          <Button onPress={onClose} isDisabled={e.busy}>
            {t('admin_fields.dialog.cancel.label')}
          </Button>
          <Button variant="primary" loading={e.busy} isDisabled={!e.name.trim()} onPress={e.submit}>
            {t('admin_fields.edit.submit.label')}
          </Button>
        </>
      }
    >
      <form
        className="dq-fields__form"
        onSubmit={(ev) => {
          ev.preventDefault();
          void e.submit();
        }}
      >
        <FormField label={t('admin_fields.form.name.label')} required>
          <Input value={e.name} maxLength={120} onChange={(ev) => e.setName(ev.target.value)} />
        </FormField>
        <FormField label={t('admin_fields.form.description.label')} optional>
          <Textarea
            value={e.description}
            rows={2}
            onChange={(ev) => e.setDescription(ev.target.value)}
          />
        </FormField>
        {e.withOptions && (
          <FormField
            label={t('admin_fields.form.options.label')}
            hint={t('admin_fields.form.options.hint')}
          >
            <Textarea value={e.options} rows={4} onChange={(ev) => e.setOptions(ev.target.value)} />
          </FormField>
        )}
        <FormError text={e.error} />
      </form>
    </Dialog>
  );
}
