import { useState } from 'react';
import { useT } from '@/platform';
import { Banner, Button, Dialog } from '@/ui-kit';
import { useMutation } from './use-query.js';

/** @param {{ open: boolean, onOpenChange: (o: boolean) => void, cycleId: string, onDeleted: () => void,
 *   errorText: (e: unknown) => string, deleteCycle: any }} props */
export function DeleteCycleDialog({
  open,
  onOpenChange,
  cycleId,
  onDeleted,
  errorText,
  deleteCycle,
}) {
  const t = useT();
  const run = useMutation(deleteCycle);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const confirm = async () => {
    setBusy(true);
    setError('');
    try {
      await run({ id: cycleId });
      onDeleted();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      alert
      dismissible={!busy}
      title={t('cycles.delete.title')}
      description={t('cycles.delete.body')}
      closeLabel={t('cycles.delete.cancel.label')}
      footer={
        <>
          <Button data-autofocus onPress={() => onOpenChange(false)} isDisabled={busy}>
            {t('cycles.delete.cancel.label')}
          </Button>
          <Button variant="danger" loading={busy} onPress={confirm}>
            {t('cycles.delete.confirm.label')}
          </Button>
        </>
      }
    >
      {error && <Banner tone="danger">{error}</Banner>}
    </Dialog>
  );
}
