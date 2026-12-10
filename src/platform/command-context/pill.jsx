import { useT } from '@/platform/i18n/react.js';
import { pillOf } from './context.js';

/** The pill above the input: what the contextual commands act on ("3 issues").
 * @param {{ context: import('./context.js').CommandContextSpec, id: string }} props */
export function ContextPill({ context, id }) {
  const t = useT();
  const { labelKey, params } = pillOf(context);
  // i18n-key: shell.command.context.items
  const text = t(labelKey, params);
  return (
    <div className="dq-command-pill" id={id} data-scope={context.scope}>
      {text}
    </div>
  );
}
