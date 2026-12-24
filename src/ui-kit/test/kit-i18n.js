// Real `en` catalogues for kit tests and stories, loaded through the runtime like the app does.
import a11y from '../../../locales/en/a11y.json';
import common from '../../../locales/en/common.json';
import dnd from '../../../locales/en/dnd.json';
import { createI18n } from '@/platform/i18n/runtime.js';

const CATALOGS = /** @type {Record<string, Record<string, string>>} */ ({ a11y, common, dnd });

/** @returns {Promise<import('@/platform/i18n/runtime.js').I18n>} */
export async function createKitI18n() {
  const i18n = createI18n({
    locale: 'en',
    dev: false,
    loaders: async (/** @type {string} */ lang, /** @type {string} */ ns) =>
      lang === 'en' ? (CATALOGS[ns] ?? null) : null,
  });
  await i18n.load(['common', 'a11y', 'dnd']);
  return i18n;
}
