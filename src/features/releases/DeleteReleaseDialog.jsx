import { useT } from '@/platform';
import { Banner, Button, Dialog } from '@/ui-kit';
import { versionsApi } from './api.js';
import { useReleaseAction } from './use-release-action.js';
import { useMutation } from './use-query.js';

/** @param {{ release: import('./releases-model.js').Version, onClose: () => void, onDeleted: () => void }} props */
export function DeleteReleaseDialog({ release, onClose, onDeleted }) {
  const t = useT();
  const del = useMutation(versionsApi.deleteVersion);
  const act = useReleaseAction('releases.delete.done.toast', onDeleted);
  return (
    <Dialog
      open
      onOpenChange={(o) => !o && onClose()}
      alert
      dismissible={!act.busy}
      title={t('releases.delete.title')}
      description={t('releases.delete.body', { name: release.name })}
      closeLabel={t('releases.dialog.cancel.label')}
      footer={
        <>
          <Button data-autofocus onPress={onClose} isDisabled={act.busy}>
            {t('releases.dialog.cancel.label')}
          </Button>
          <Button
            variant="danger"
            loading={act.busy}
            onPress={() =>
              act.submit(() => del({ id: release.id }), { name: release.name }, { id: release.id })
            }
          >
            {t('releases.delete.confirm.label')}
          </Button>
        </>
      }
    >
      {act.error && <Banner tone="danger">{act.error}</Banner>}
    </Dialog>
  );
}
