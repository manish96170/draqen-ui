import { useT } from '@/platform';
import { Button, DatePicker, Dialog, FormField, Input } from '@/ui-kit';
import { useCreateCycle } from './use-create-cycle.js';

/** Rendered only with a message, so the alert role is absent otherwise. @param {{ text: string }} props */
function FormError({ text }) {
  return text ? (
    <p className="dq-cycles__muted" role="alert">
      {text}
    </p>
  ) : null;
}

/** Create form over the generated `createCycle`.
 * @param {{ open: boolean, onOpenChange: (open: boolean) => void, teamId: string, onDone: () => unknown }} props */
export function CreateCycleDialog({ open, onOpenChange, teamId, onDone }) {
  const t = useT();
  const { form, set, error, busy, submit } = useCreateCycle({
    teamId,
    onCreated: () => {
      onOpenChange(false);
      void onDone();
    },
  });
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={t('cycles.create.title')}
      dismissible={!busy}
      closeLabel={t('cycles.create.cancel.label')}
      footer={
        <>
          <Button onPress={() => onOpenChange(false)} isDisabled={busy}>
            {t('cycles.create.cancel.label')}
          </Button>
          <Button variant="primary" loading={busy} onPress={submit}>
            {t('cycles.create.submit.label')}
          </Button>
        </>
      }
    >
      <form
        className="dq-cycles__form"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <FormField
          label={t('cycles.create.name.label')}
          hint={t('cycles.create.name.hint')}
          optional
        >
          <Input
            value={form.name}
            maxLength={120}
            onChange={(e) => set({ name: e.target.value })}
          />
        </FormField>
        <div className="dq-cycles__actions">
          <DatePicker
            label={t('cycles.create.starts.label')}
            value={form.starts}
            onChange={(starts) => set({ starts })}
          />
          <DatePicker
            label={t('cycles.create.ends.label')}
            value={form.ends}
            onChange={(ends) => set({ ends })}
            min={form.starts ?? undefined}
          />
        </div>
        <FormError text={error} />
      </form>
    </Dialog>
  );
}
