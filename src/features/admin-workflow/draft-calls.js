import { workflowsApi } from './api.js';

/** The request of each confirmed operation: its endpoint and how to call it with the attempt's Idempotency-Key.
 * Discard is a DELETE and takes no key; publish carries `expected_draft_version`.
 * @param {any} workflow @returns {Record<string, { endpoint: any, call: (run: (a: any) => Promise<any>, k: string) => Promise<any> }>} */
export const draftCalls = (workflow) => ({
  discard: { endpoint: workflowsApi.discardWorkflowDraft, call: (run) => run({ id: workflow.id }) },
  publish: {
    endpoint: workflowsApi.publishWorkflowDraft,
    call: (run, k) =>
      run({
        id: workflow.id,
        'Idempotency-Key': k,
        body: { expected_draft_version: workflow.draft?.version },
      }),
  },
  archive: {
    endpoint: workflowsApi.archiveWorkflow,
    call: (run, k) => run({ id: workflow.id, 'Idempotency-Key': k }),
  },
  restore: {
    endpoint: workflowsApi.restoreWorkflow,
    call: (run, k) => run({ id: workflow.id, 'Idempotency-Key': k }),
  },
});
