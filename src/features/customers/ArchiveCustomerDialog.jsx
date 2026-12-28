import { useT } from '@/platform';
import { Banner, Button, Dialog } from '@/ui-kit';
import { customersApi } from './api.js';
import { useCustomerAction } from './use-customer-action.js';
import { useMutation } from './use-query.js';

/** @param {{ customer: import('./customers-model.js').Customer, onClose: () => void, onDone: () => void }} props */
export function ArchiveCustomerDialog({ customer, onClose, onDone }) {
  const t = useT();
  const archive = useMutation(customersApi.archiveCustomer);
  const act = useCustomerAction('customers.archive.done.toast', onDone);
  return (
    <Dialog
      open
      onOpenChange={(o) => !o && onClose()}
      alert
      dismissible={!act.busy}
      title={t('customers.archive.title')}
      description={t('customers.archive.body', { name: customer.name })}
      closeLabel={t('customers.dialog.cancel.label')}
      footer={
        <>
          <Button data-autofocus onPress={onClose} isDisabled={act.busy}>
            {t('customers.dialog.cancel.label')}
          </Button>
          <Button
            variant="danger"
            loading={act.busy}
            onPress={() =>
              act.submit(
                (k) => archive({ customerId: customer.id, 'Idempotency-Key': k }),
                { name: customer.name },
                { id: customer.id },
              )
            }
          >
            {t('customers.archive.confirm.label')}
          </Button>
        </>
      }
    >
      {act.error && <Banner tone="danger">{act.error}</Banner>}
    </Dialog>
  );
}
