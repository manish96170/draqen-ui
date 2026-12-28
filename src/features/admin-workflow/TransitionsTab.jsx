import { useLocale, useT } from '@/platform';
import { Banner, SimpleTable } from '@/ui-kit';
import { transitionColumns } from './transition-columns.jsx';
import { useDraftPatch } from './use-draft-patch.js';
import { canPatch, docOf, transitionOp } from './workflows-model.js';

/** Transitions of the shown document with their access and gates (read), and an enable switch that patches the draft.
 * @param {{ workflow: any, permissions: string[], onChanged: () => unknown }} props */
export function TransitionsTab({ workflow, permissions, onChanged }) {
  const t = useT();
  const { locale } = useLocale();
  const p = useDraftPatch(workflow, 'admin_workflows.draft.saved.toast', onChanged);
  const doc = docOf(workflow);
  const editable = canPatch(permissions) && !workflow.archived_at && !p.busy;
  const toggle = (/** @type {any} */ tr, /** @type {boolean} */ on) =>
    p.apply([transitionOp(tr, on)], `${tr.id}:${on}`);
  return (
    <>
      {p.error && <Banner tone="danger">{p.error}</Banner>}
      <SimpleTable
        label={t('admin_workflows.transitions.table.aria')}
        columns={transitionColumns(t, { sts: doc.statuses, locale, editable, toggle })}
        rows={doc.transitions}
        getRowId={(tr) => tr.id}
        empty={t('admin_workflows.transitions.empty.title')}
      />
    </>
  );
}
