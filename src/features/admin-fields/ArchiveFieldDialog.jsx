import { useT } from '@/platform';
import { Banner, Button, Dialog } from '@/ui-kit';
import { fieldsApi } from './api.js';
import { useFieldAction } from './use-field-action.js';
import { useMutation } from './use-query.js';

/** Archive or restore confirmation. Archiving hides the field from forms, filters and columns; data is kept.
 * @param {{ field: import('./fields-model.js').FieldDef, onClose: () => void, onDone: () => unknown }} props */
export function ArchiveFieldDialog({ field, onClose, onDone }) {
  const t = useT();
  const restoring = field.archived;
  const run = useMutation(restoring ? fieldsApi.restoreField : fieldsApi.archiveField);
  const act = useFieldAction(
    restoring ? 'admin_fields.restore.done.toast' : 'admin_fields.archive.done.toast',
    () => {
      onClose();
      void onDone();
    },
  );
  const confirm = () =>
    act.submit((k) => run({ id: field.id, 'Idempotency-Key': k }), { name: field.key });
  return (
    <Dialog
      open
      alert
      onOpenChange={(o) => !o && onClose()}
      dismissible={!act.busy}
      title={restoring ? t('admin_fields.restore.title') : t('admin_fields.archive.title')}
      description={restoring ? t('admin_fields.restore.body') : t('admin_fields.archive.body')}
      closeLabel={t('admin_fields.dialog.cancel.label')}
      footer={
        <>
          <Button data-autofocus onPress={onClose} isDisabled={act.busy}>
            {t('admin_fields.dialog.cancel.label')}
          </Button>
          <Button variant={restoring ? 'primary' : 'danger'} loading={act.busy} onPress={confirm}>
            {restoring
              ? t('admin_fields.restore.confirm.label')
              : t('admin_fields.archive.confirm.label')}
          </Button>
        </>
      }
    >
      {act.error && <Banner tone="danger">{act.error}</Banner>}
    </Dialog>
  );
}
