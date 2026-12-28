import { useState } from 'react';
import { useT } from '@/platform';
import { Button, PermissionGate, Tooltip } from '@/ui-kit';
import { ArchiveCustomerDialog } from './ArchiveCustomerDialog.jsx';
import { CustomerFormDialog } from './CustomerFormDialog.jsx';

const UNAVAILABLE = ['merge', 'import', 'health', 'tiers'];

/** @param {ReturnType<typeof useT>} t */
const labelsOf = (t) =>
  // i18n-key: customers.action.merge.label, customers.action.import.label, customers.action.health.label, customers.action.tiers.label
  UNAVAILABLE.map((id) => ({ id, label: t(`customers.action.${id}.label`) }));

/** Buttons of the detail drawer. Edit and archive are real; merging, import, the health explanation and tier admin are
 * disabled with a stated reason until the page reads them.
 * @param {{ customer: import('./customers-model.js').Customer, permissions: string[], onChanged: () => unknown, onClose: () => void, onStale: () => unknown }} props */
export function CustomerActions({ customer, permissions, onChanged, onClose, onStale }) {
  const t = useT();
  const [dialog, setDialog] = useState(/** @type {null | 'edit' | 'archive'} */ (null));
  const archived = customer.status === 'archived';
  return (
    <div className="dq-customers__actions" data-tour-id="customers.detail.actions">
      {labelsOf(t).map(({ id, label }) => (
        <Tooltip key={id} content={t('customers.unavailable.hint')}>
          <Button isDisabled aria-label={`${label}: ${t('customers.unavailable.hint')}`}>
            {label}
          </Button>
        </Tooltip>
      ))}
      <PermissionGate permissions={permissions} perm="customer.edit">
        <Button onPress={() => setDialog('edit')} isDisabled={archived}>
          {t('customers.edit.open.label')}
        </Button>
        {!archived && (
          <Button variant="danger" icon="folder" onPress={() => setDialog('archive')}>
            {t('customers.archive.open.label')}
          </Button>
        )}
      </PermissionGate>
      {dialog === 'edit' && (
        <CustomerFormDialog
          customer={customer}
          onClose={() => setDialog(null)}
          onDone={onChanged}
          onStale={onStale}
        />
      )}
      {dialog === 'archive' && (
        <ArchiveCustomerDialog
          customer={customer}
          onClose={() => setDialog(null)}
          onDone={async () => {
            setDialog(null);
            onClose();
            await onChanged();
          }}
        />
      )}
    </div>
  );
}
