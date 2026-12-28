// Admin fields (F06): the field catalogue and the configuration matrix. Generated client only; the page chunk and its API module load on the first visit.
import { defineFeature } from '@/platform';

export default defineFeature({
  id: 'admin-fields',
  routes: [
    {
      id: 'admin_fields.page',
      path: '/admin/fields',
      guard: { atom: 'field.definition.read' },
      chunk: () => import('./AdminFieldsPage.jsx'),
      title: (/** @type {any} */ _params, /** @type {(k: string) => string} */ t) =>
        t('admin_fields.page.title'),
    },
  ],
  i18n: ['admin_fields'],
});
