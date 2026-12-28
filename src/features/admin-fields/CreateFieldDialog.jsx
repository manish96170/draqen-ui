import { useT } from '@/platform';
import { Button, Dialog } from '@/ui-kit';
import { CreateFieldForm } from './CreateFieldForm.jsx';
import { useCreateField } from './use-create-field.js';

/** Create form over the generated `createField`. Definitions apply at once (they are inert until configured).
 * @param {{ open: boolean, onOpenChange: (open: boolean) => void, onDone: () => unknown }} props */
export function CreateFieldDialog({ open, onOpenChange, onDone }) {
  const t = useT();
  const c = useCreateField({
    onCreated: () => {
      onOpenChange(false);
      void onDone();
    },
  });
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={t('admin_fields.create.title')}
      dismissible={!c.busy}
      closeLabel={t('admin_fields.dialog.cancel.label')}
      footer={
        <>
          <Button onPress={() => onOpenChange(false)} isDisabled={c.busy}>
            {t('admin_fields.dialog.cancel.label')}
          </Button>
          <Button variant="primary" loading={c.busy} onPress={c.submit}>
            {t('admin_fields.create.submit.label')}
          </Button>
        </>
      }
    >
      <CreateFieldForm
        form={c.form}
        set={c.set}
        keyText={c.keyText}
        error={c.error}
        onSubmit={c.submit}
      />
    </Dialog>
  );
}
