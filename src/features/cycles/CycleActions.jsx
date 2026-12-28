import { useState } from 'react';
import { useT } from '@/platform';
import { Button, PermissionGate, Tooltip, useToast } from '@/ui-kit';
import { cyclesApi } from './api.js';
import { errorText } from './cycles-model.js';
import { CompletionPreview } from './CompletionPreview.jsx';
import { DeleteCycleDialog } from './DeleteCycleDialog.jsx';

const UNAVAILABLE = ['edit', 'complete', 'undo', 'capacity', 'review', 'charts'];

/** @param {ReturnType<typeof useT>} t */
const labelsOf = (t) =>
  // i18n-key: cycles.action.edit.label, cycles.action.complete.label, cycles.action.undo.label, cycles.action.capacity.label, cycles.action.review.label, cycles.action.charts.label
  UNAVAILABLE.map((id) => ({ id, label: t(`cycles.action.${id}.label`) }));

/** Buttons of the detail drawer. Delete is real (deleteCycle); the others need operations that are not mounted yet,
 * so they stay disabled with a stated reason. @param {{ cycle: import('./cycles-model.js').Cycle, permissions: string[], onClose: () => void, onChanged: () => unknown }} props */
export function CycleActions({ cycle, permissions, onClose, onChanged }) {
  const t = useT();
  const toast = useToast();
  const [asking, setAsking] = useState(false);
  const [preview, setPreview] = useState(false);
  return (
    <div className="dq-cycles__actions">
      {labelsOf(t).map(({ id, label }) => (
        <Tooltip key={id} content={t('cycles.unavailable.hint')}>
          <Button isDisabled aria-label={`${label}: ${t('cycles.unavailable.hint')}`}>
            {label}
          </Button>
        </Tooltip>
      ))}
      <PermissionGate permissions={permissions} perm="cycle.complete">
        <Button onPress={() => setPreview(true)}>{t('cycles.preview.title')}</Button>
      </PermissionGate>
      <PermissionGate permissions={permissions} perm="cycle.manage">
        <Button
          variant="danger"
          icon="trash"
          isDisabled={cycle.state !== 'upcoming'}
          onPress={() => setAsking(true)}
        >
          {t('cycles.delete.open.label')}
        </Button>
      </PermissionGate>
      {cycle.state !== 'upcoming' && permissions.includes('cycle.manage') && (
        <p className="dq-cycles__muted">{t('cycles.delete.locked.hint')}</p>
      )}
      <CompletionPreview cycleId={cycle.id} open={preview} onClose={() => setPreview(false)} />
      <DeleteCycleDialog
        open={asking}
        onOpenChange={setAsking}
        cycleId={cycle.id}
        onDeleted={() => {
          toast.push({ title: t('cycles.delete.done.toast'), kind: 'success' });
          setAsking(false);
          onClose();
          void onChanged();
        }}
        errorText={(e) => errorText(t, e)}
        deleteCycle={cyclesApi.deleteCycle}
      />
    </div>
  );
}
