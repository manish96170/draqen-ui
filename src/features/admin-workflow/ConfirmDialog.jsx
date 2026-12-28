import { useT } from '@/platform';
import { Banner, Button, Dialog } from '@/ui-kit';
import { useMutation } from './use-query.js';
import { useWorkflowAction } from './use-workflow-action.js';

/** @param {(k: string) => string} t @param {string} kind */
function wording(t, kind) {
  switch (kind) {
    case 'discard':
      return {
        title: t('admin_workflows.discard.title'),
        body: t('admin_workflows.discard.body'),
        confirm: t('admin_workflows.discard.confirm.label'),
      };
    case 'publish':
      return {
        title: t('admin_workflows.publish.title'),
        body: t('admin_workflows.publish.body'),
        confirm: t('admin_workflows.publish.confirm.label'),
      };
    case 'restore':
      return {
        title: t('admin_workflows.restore.title'),
        body: t('admin_workflows.restore.body'),
        confirm: t('admin_workflows.restore.confirm.label'),
      };
    default:
      return {
        title: t('admin_workflows.archive.title'),
        body: t('admin_workflows.archive.body'),
        confirm: t('admin_workflows.archive.confirm.label'),
      };
  }
}

/** One confirmation for the draft and lifecycle operations. `call(run, key)` makes the request with the attempt's
 * Idempotency-Key; the dialog closes and `onDone` runs once it succeeded.
 * @param {{ kind: 'discard' | 'archive' | 'restore' | 'publish', endpoint: any, call: (run: (arg: any) => Promise<any>, key: string) => Promise<any>,
 *   onClose: () => void, onDone: () => unknown }} props */
export function ConfirmDialog({ kind, endpoint, call, onClose, onDone }) {
  const t = useT();
  const run = useMutation(endpoint);
  const act = useWorkflowAction(`admin_workflows.${kind}.done.toast`, async () => {
    onClose();
    await onDone();
  });
  const words = wording(t, kind);
  const danger = kind === 'discard' || kind === 'archive';
  return (
    <Dialog
      open
      alert
      onOpenChange={(o) => !o && onClose()}
      dismissible={!act.busy}
      title={words.title}
      description={words.body}
      closeLabel={t('admin_workflows.dialog.cancel.label')}
      footer={
        <>
          <Button data-autofocus onPress={onClose} isDisabled={act.busy}>
            {t('admin_workflows.dialog.cancel.label')}
          </Button>
          <Button
            variant={danger ? 'danger' : 'primary'}
            loading={act.busy}
            onPress={() => act.submit((k) => call(run, k))}
          >
            {words.confirm}
          </Button>
        </>
      }
    >
      {act.error && <Banner tone="danger">{act.error}</Banner>}
    </Dialog>
  );
}
