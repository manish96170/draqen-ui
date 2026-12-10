import { useMemo, useState } from 'react';
import { useCommandContext, useT } from '@/platform';

/** Example of the command context API: the page is an "issue" scope; selecting rows switches to "selection". */
export default function ExamplePage() {
  const t = useT();
  const [selected, setSelected] = useState(0);
  const spec = useMemo(
    () =>
      selected
        ? {
            scope: 'selection',
            targets: Array.from({ length: selected }, (_, i) => `EX-${i + 1}`),
            priority: 1,
            commands: () => [
              { id: 'example.bulk', title: t('example.context.bulk.label'), perform: () => {} },
            ],
          }
        : {
            scope: 'issue',
            targets: ['EX-1'],
            commands: () => [
              { id: 'example.issue', title: t('example.context.issue.label'), perform: () => {} },
              {
                id: 'example.admin.only',
                title: t('example.context.admin.label'),
                atom: 'workspace.admin',
                perform: () => {},
              },
            ],
          },
    [selected, t],
  );
  useCommandContext(spec);
  return (
    <>
      <p>Example feature page</p>
      <button type="button" onClick={() => setSelected((n) => (n ? 0 : 3))}>
        {t('example.context.toggle.label')}
      </button>
    </>
  );
}
