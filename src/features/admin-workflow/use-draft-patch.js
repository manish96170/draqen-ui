import { workflowsApi } from './api.js';
import { useMutation } from './use-query.js';
import { useWorkflowAction } from './use-workflow-action.js';

/** `patchWorkflowDraft` with `expected_draft_version` (when a draft is open) and one Idempotency-Key per logical edit.
 * @param {any} workflow @param {string} doneKey @param {() => unknown} onDone */
export function useDraftPatch(workflow, doneKey, onDone) {
  const patch = useMutation(workflowsApi.patchWorkflowDraft);
  const act = useWorkflowAction(doneKey, onDone);
  /** @param {import('./workflows-model.js').DraftOp[]} ops @param {string} body identifies the edit */
  const apply = (ops, body) =>
    act.submit(
      (k) =>
        patch({
          id: workflow.id,
          'Idempotency-Key': k,
          draftPatch: {
            ...(workflow.draft && { expected_draft_version: workflow.draft.version }),
            ops,
          },
        }),
      {},
      body,
    );
  return { apply, error: act.error, busy: act.busy };
}
