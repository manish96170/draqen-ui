// The languages the picker may offer: those whose catalogues are shipped (a folder under `locales/`) and that the
// locale set enables. Pseudo-locales (generated test catalogues) are listed in dev builds only.
import { isPseudo } from '@/platform/i18n/locale-map.js';
import { getLocale } from '@/platform/i18n/locale-set.js';

/** Every `locales/<lang>/common.json` is a shipped language; the glob is the same one the catalogue loader uses. */
const shipped = import.meta.glob('/locales/*/common.json');

/** @param {string[]} codes @param {boolean} dev @returns {{ id: string, label: string }[]} */
export function languageOptions(codes, dev) {
  return codes.flatMap((code) => {
    const info = getLocale(code);
    if (info?.enabled) return [{ id: code, label: info.nativeName }];
    return dev && isPseudo(code) ? [{ id: code, label: code }] : [];
  });
}

export const shippedLanguages = () =>
  languageOptions(
    Object.keys(shipped).map((p) => p.split('/')[2]),
    Boolean(import.meta.env?.DEV),
  );
