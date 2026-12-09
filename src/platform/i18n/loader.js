/// <reference types="vite/client" />
// Default catalogue loader: one lazy chunk per locales/<lang>/<ns>.json (nothing is fetched until asked).
// Resolves null when a language has no file for the namespace (a regional file may not exist).

const files = import.meta.glob('/locales/*/*.json');
const SAFE = /^[A-Za-z][A-Za-z0-9_-]*$/;

/** @returns {import('./catalog.js').Loader} */
export function createGlobLoader() {
  return async (lang, ns) => {
    const path = `/locales/${lang}/${ns}.json`;
    if (!SAFE.test(lang) || !SAFE.test(ns) || !Object.hasOwn(files, path)) return null;
    return files[path]();
  };
}
