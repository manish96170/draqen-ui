import { useT } from '@/platform';
import { Banner, Button, Dialog, Skeleton } from '@/ui-kit';
import { cyclesApi } from './api.js';
import { useQuery } from './use-query.js';

/** Read-only preview of what completing the cycle would do (previewCycleCompletion). Completing itself needs
 * completeCycle, which is not mounted yet. @param {{ cycleId: string, open: boolean, onClose: () => void }} props */
export function CompletionPreview({ cycleId, open, onClose }) {
  const t = useT();
  const q = useQuery(cyclesApi.previewCycleCompletion, { id: cycleId }, { skip: !open });
  const p = q.data;
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => !o && onClose()}
      title={t('cycles.preview.title')}
      closeLabel={t('cycles.detail.close.label')}
      footer={<Button onPress={onClose}>{t('cycles.detail.close.label')}</Button>}
    >
      {q.loading && <Skeleton lines={3} />}
      {q.error && !p && <Banner tone="danger">{t('cycles.error.generic.body')}</Banner>}
      {p && (
        <>
          <p>{t('cycles.preview.body', { count: p.unfinished_count })}</p>
          <p className="dq-cycles__muted">
            {p.will_create_target || !p.target_cycle
              ? t('cycles.preview.target_new.body')
              : t('cycles.preview.target_existing.body', { number: p.target_cycle.number })}
          </p>
        </>
      )}
    </Dialog>
  );
}
