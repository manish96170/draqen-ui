// PUBLIC API barrel of the platform (F26 2.2). Features import only from '@/platform'.
// Owner feature: F26. Keep this barrel Node-loadable until the generator resolves features another way.
export { defineFeature } from './features/defineFeature.js';
export { createRegistry, injectReducer } from './features/registry.js';
export {
  createI18n,
  negotiateLocale,
  pickerLocales,
  loadRouteNamespaces,
  bindRoot as bindI18nRoot,
} from './i18n/index.js';
export { I18nProvider, useFormat, useLocale, useNamespaces, useT } from './i18n/react.js';
export * from './theme/index.js';
export {
  createRouter,
  createBrowserHistory,
  createMemoryHistory,
  evaluateGuard,
} from './router/index.js';
export {
  Link,
  Outlet,
  RouterProvider,
  useNavigate,
  useParams,
  usePrefetch,
  useRoute,
  useSearchParams,
} from './router/react.jsx';
