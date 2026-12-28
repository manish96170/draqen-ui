// Customers (F14): the customer organisation list. Generated client only; the page chunk and its API module load on the first visit.
import { defineFeature } from '@/platform';

export default defineFeature({
  id: 'customers',
  routes: [
    {
      id: 'customers.page',
      path: '/customers',
      chunk: () => import('./CustomersPage.jsx'),
      title: (/** @type {any} */ _params, /** @type {(k: string) => string} */ t) =>
        t('customers.page.title'),
    },
  ],
  i18n: ['customers'],
});
