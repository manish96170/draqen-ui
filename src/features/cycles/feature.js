// Cycles (F11): the team cycles page. Generated client only; the page chunk and its API module load on the first visit.
import { defineFeature } from '@/platform';

export default defineFeature({
  id: 'cycles',
  routes: [
    {
      id: 'cycles.team',
      path: '/team/:team/cycles',
      chunk: () => import('./CyclesPage.jsx'),
      title: (/** @type {any} */ _params, /** @type {(k: string) => string} */ t) =>
        t('cycles.page.title'),
    },
  ],
  i18n: ['cycles'],
});
