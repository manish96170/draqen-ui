import { useT } from '@/platform';
import { Button, Dialog, FormField, Input, Select, Textarea } from '@/ui-kit';
import { FormError } from './FormError.jsx';
import { STATES } from './releases-model.js';
import { useReleaseForm } from './use-release-form.js';

/** @param {ReturnType<typeof useT>} t @param {string} id */
export const stateLabel = (t, id) =>
  // i18n-key: releases.state.planned.label, releases.state.in_progress.label, releases.state.released.label, releases.state.archived.label
  t(`releases.state.${id}.label`);

/** @param {{ form: import('./releases-model.js').Form, set: (p: Partial<import('./releases-model.js').Form>) => void,
 *   release: import('./releases-model.js').Version | null, teams: { id: string, name: string }[] }} props */
function ReleaseFields({ form, set, release, teams }) {
  const t = useT();
  const scopes = [
    { id: '', label: t('releases.scope.workspace.label') },
    ...teams.map((x) => ({ id: x.id, label: x.name })),
  ];
  return (
    <>
      <FormField label={t('releases.form.name.label')} required>
        <Input value={form.name} maxLength={120} onChange={(e) => set({ name: e.target.value })} />
      </FormField>
      {!release && (
        <FormField label={t('releases.form.scope.label')} hint={t('releases.form.scope.hint')}>
          <Select options={scopes} value={form.team} onChange={(team) => set({ team })} />
        </FormField>
      )}
      {release && (
        <FormField label={t('releases.form.state.label')}>
          <Select
            options={STATES.map((id) => ({ id, label: stateLabel(t, id) }))}
            value={form.state}
            onChange={(state) => set({ state: /** @type {any} */ (state) })}
          />
        </FormField>
      )}
      <div className="dq-releases__row">
        <FormField label={t('releases.form.start.label')}>
          <Input
            type="date"
            value={form.start ?? ''}
            onChange={(e) => set({ start: e.target.value || null })}
          />
        </FormField>
        <FormField label={t('releases.form.end.label')}>
          <Input
            type="date"
            value={form.end ?? ''}
            min={form.start ?? undefined}
            onChange={(e) => set({ end: e.target.value || null })}
          />
        </FormField>
      </div>
      <FormField label={t('releases.form.description.label')} optional>
        <Textarea
          value={form.description}
          rows={3}
          onChange={(e) => set({ description: e.target.value })}
        />
      </FormField>
    </>
  );
}

/** Create (no `release`) or edit form. Mounted only while open, so it starts from the current release.
 * @param {{ release: import('./releases-model.js').Version | null, teams: { id: string, name: string }[],
 *   onClose: () => void, onDone: () => unknown }} props */
export function ReleaseFormDialog({ release, teams, onClose, onDone }) {
  const t = useT();
  const f = useReleaseForm({
    release,
    onSaved: () => {
      onClose();
      void onDone();
    },
  });
  const { form, set } = f;
  return (
    <Dialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={release ? t('releases.edit.title') : t('releases.create.title')}
      dismissible={!f.busy}
      closeLabel={t('releases.dialog.cancel.label')}
      footer={
        <>
          <Button onPress={onClose} isDisabled={f.busy}>
            {t('releases.dialog.cancel.label')}
          </Button>
          <Button variant="primary" loading={f.busy} onPress={f.submit}>
            {release ? t('releases.edit.submit.label') : t('releases.create.submit.label')}
          </Button>
        </>
      }
    >
      <form
        className="dq-releases__form"
        onSubmit={(e) => {
          e.preventDefault();
          void f.submit();
        }}
      >
        <ReleaseFields form={form} set={set} release={release} teams={teams} />
        <FormError text={f.error} />
      </form>
    </Dialog>
  );
}
