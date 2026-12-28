// Admin workflows (F06): workflow detail, draft edits and status visibility. Generated client only; the page chunk and its API module load on the first visit.
import { defineFeature } from '@/platform';

const title = (/** @type {any} */ _params, /** @type {(k: string) => string} */ t) =>
  t('admin_workflows.page.title');

export default defineFeature({
  id: 'admin-workflow',
  routes: [
    {
      id: 'admin_workflows.page',
      path: '/admin/workflows',
      guard: { atom: 'workflow.read' },
      chunk: () => import('./AdminWorkflowsPage.jsx'),
      title,
    },
    {
      id: 'admin_workflows.statuses',
      path: '/admin/statuses',
      guard: { atom: 'workflow.read' },
      chunk: () => import('./AdminWorkflowsPage.jsx'),
      title,
    },
  ],
  i18n: ['admin_workflows'],
});
