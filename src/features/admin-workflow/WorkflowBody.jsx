import { useState } from 'react';
import { useT } from '@/platform';
import { TabPanel, Tabs } from '@/ui-kit';
import { DraftBar } from './DraftBar.jsx';
import { GateTypes } from './GateTypes.jsx';
import { StatusDialog } from './StatusDialog.jsx';
import { StatusesTab } from './StatusesTab.jsx';
import { TransitionsTab } from './TransitionsTab.jsx';
import { VisibilityTab } from './VisibilityTab.jsx';

/** The draft bar, the four tabs and the status dialog of one loaded workflow.
 * @param {{ workflow: any, permissions: string[], tab: string, setTab: (t: string) => void, onChanged: () => unknown }} props */
export function WorkflowBody({ workflow: w, permissions, tab, setTab, onChanged }) {
  const t = useT();
  const [editing, setEditing] = useState(/** @type {string | null} */ (null));
  const doc = w.draft?.document ?? w.live;
  const items = [
    { id: 'statuses', label: t('admin_workflows.tab.statuses.label'), count: doc?.statuses.length },
    {
      id: 'transitions',
      label: t('admin_workflows.tab.transitions.label'),
      count: doc?.transitions.length,
    },
    { id: 'visibility', label: t('admin_workflows.tab.visibility.label') },
    { id: 'gates', label: t('admin_workflows.tab.gates.label') },
  ];
  const status = doc?.statuses.find((/** @type {any} */ s) => s.id === editing);
  return (
    <>
      <DraftBar workflow={w} permissions={permissions} onChanged={onChanged} />
      <Tabs items={items} value={tab} onChange={setTab} label={t('admin_workflows.tab.aria')} />
      <TabPanel id="statuses" value={tab}>
        <StatusesTab workflow={w} permissions={permissions} onEdit={setEditing} />
      </TabPanel>
      <TabPanel id="transitions" value={tab}>
        <TransitionsTab workflow={w} permissions={permissions} onChanged={onChanged} />
      </TabPanel>
      <TabPanel id="visibility" value={tab}>
        <VisibilityTab workflow={w} permissions={permissions} />
      </TabPanel>
      <TabPanel id="gates" value={tab}>
        <GateTypes permissions={permissions} />
      </TabPanel>
      {status && (
        <StatusDialog
          workflow={w}
          status={status}
          permissions={permissions}
          onClose={() => setEditing(null)}
          onDone={onChanged}
        />
      )}
    </>
  );
}
