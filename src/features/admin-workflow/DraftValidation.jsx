import { useEffect, useState } from 'react';
import { useT } from '@/platform';
import { Banner } from '@/ui-kit';
import { workflowsApi } from './api.js';
import { useMutation } from './use-query.js';
import { errorText } from './workflows-model.js';

/** Runs validateWorkflowDraft once when mounted with `run` and lists the findings. The parent remounts it (key) to run again.
 * @param {{ id: string, run: boolean }} props */
export function DraftValidation({ id, run }) {
  const t = useT();
  const validate = useMutation(workflowsApi.validateWorkflowDraft);
  const [result, setResult] = useState(/** @type {any} */ (null));
  const [error, setError] = useState('');
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs once per mount
  useEffect(() => {
    if (!run) return;
    validate({ id }).then(setResult, (/** @type {any} */ e) => setError(errorText(t, e)));
  }, []);
  if (error) return <Banner tone="danger">{error}</Banner>;
  if (!result) return null;
  return (
    <Banner
      tone={result.ok ? 'success' : 'danger'}
      title={
        result.ok
          ? t('admin_workflows.validate.ok.title')
          : t('admin_workflows.validate.failed.title')
      }
    >
      <ul className="dq-wf__findings">
        {[...result.errors, ...result.warnings].map((/** @type {any} */ f) => (
          <li key={`${f.code}:${f.path}`}>
            <code>{f.code}</code> {f.path}
          </li>
        ))}
      </ul>
    </Banner>
  );
}
