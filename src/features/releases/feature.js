// Releases (F11): the planning versions page. Generated client only; the page chunk and its API module load on the first visit.
import { defineFeature } from '@/platform';

export default defineFeature({
  id: 'releases',
  routes: [
    {
      id: 'releases.page',
      path: '/releases',
      chunk: () => import('./ReleasesPage.jsx'),
      title: (/** @type {any} */ _params, /** @type {(k: string) => string} */ t) =>
        t('releases.page.title'),
    },
  ],
  i18n: ['releases'],
});
