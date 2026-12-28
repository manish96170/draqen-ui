import { useT } from '@/platform';
import { Banner, Button, Dialog } from '@/ui-kit';
import { configsApi } from './api.js';
import { useFieldAction } from './use-field-action.js';
import { useMutation } from './use-query.js';

/** Confirmation to throw away the pending configuration draft (discardFieldConfigDraft).
 * @param {{ open: boolean, onOpenChange: (o: boolean) => void, onDone: () => unknown }} props */
export function DiscardDraftDialog({ open, onOpenChange, onDone }) {
  const t = useT();
  const run = useMutation(configsApi.discardFieldConfigDraft);
  const act = useFieldAction('admin_fields.matrix.discard.done.toast', () => {
    onOpenChange(false);
    void onDone();
  });
  return (
    <Dialog
      open={open}
      alert
      onOpenChange={onOpenChange}
      dismissible={!act.busy}
      title={t('admin_fields.matrix.discard.title')}
      description={t('admin_fields.matrix.discard.body')}
      closeLabel={t('admin_fields.dialog.cancel.label')}
      footer={
        <>
          <Button data-autofocus onPress={() => onOpenChange(false)} isDisabled={act.busy}>
            {t('admin_fields.dialog.cancel.label')}
          </Button>
          <Button
            variant="danger"
            loading={act.busy}
            onPress={() => act.submit(() => run(undefined))}
          >
            {t('admin_fields.matrix.discard.confirm.label')}
          </Button>
        </>
      }
    >
      {act.error && <Banner tone="danger">{act.error}</Banner>}
    </Dialog>
  );
}
