// React bindings. Lazy by construction: nothing imports this module until a React feature needs it, so
// the <draqen-app> entry stays tiny. The runtime itself stays React-free.
import {
  createContext,
  createElement,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from 'react';
import { pickerLocales } from './locale-set.js';
import { renderParts } from './rich.js';

/** @typedef {import('./runtime.js').I18n} I18n */
const Ctx = createContext(/** @type {I18n | null} */ (null));

/** @param {{ i18n: I18n, children?: import('react').ReactNode }} props */
export const I18nProvider = ({ i18n, children }) =>
  createElement(Ctx.Provider, { value: i18n }, children);

/** @returns {I18n} the runtime, re-rendering the caller when the locale or catalogues change */
export function useI18n() {
  const i18n = useContext(Ctx);
  if (!i18n) throw new Error('useI18n must be used inside <I18nProvider>');
  useSyncExternalStore(i18n.subscribe, i18n.getSnapshot, i18n.getSnapshot);
  return i18n;
}

/** @returns {((key: string, params?: Record<string, unknown>) => string) & { rich: (key: string,
 *   params?: Record<string, unknown>, tagProps?: import('./rich.js').TagProps) => import('react').ReactNode }} */
export function useT() {
  const i18n = useI18n();
  const version = i18n.getSnapshot().version;
  return useMemo(() => {
    void version;
    /** @type {(key: string, params?: Record<string, unknown>) => string} */
    const t = (key, params) => i18n.t(key, params);
    /** @type {(key: string, params?: Record<string, unknown>, tagProps?: import('./rich.js').TagProps) => import('react').ReactNode} */
    const rich = (key, params, tagProps) => renderParts(i18n.parts(key, params), tagProps);
    return Object.assign(t, { rich });
  }, [i18n, version]);
}

/** @returns {{ locale: string, dir: 'ltr'|'rtl', setLocale: I18n['setLocale'], supported: ReturnType<typeof pickerLocales> }} */
export function useLocale() {
  const i18n = useI18n();
  const { locale, dir } = i18n.getSnapshot();
  return { locale, dir, setLocale: (next) => i18n.setLocale(next), supported: pickerLocales() };
}

/** @returns {I18n['fmt']} formatters for the current formatting locale and zone */
export const useFormat = () => useI18n().fmt;

/** Loads namespaces when a component mounts (route entry). @param {string[]} namespaces */
export function useNamespaces(namespaces) {
  const i18n = useContext(Ctx);
  const key = namespaces.join(',');
  useEffect(() => {
    void i18n?.load(key.split(',').filter(Boolean));
  }, [i18n, key]);
}
