// Generates the pseudo-locales (en-XA, en-XL, ar-XB) from locales/en into locales/pseudo/<kind>/<ns>.json.
// The output is git-ignored and never shipped (docs i18n-keys.md section 11). The runtime can also build
// the same catalogues on the fly (?i18n=pseudo), so this script is for tools, screenshots and e2e fixtures.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pseudoCatalog } from '../src/platform/i18n/pseudo.js';

export const KINDS = ['en-XA', 'en-XL', 'ar-XB'];

/** @param {string} root repository root @returns {string[]} written files */
export function generatePseudo(root) {
  const enDir = path.join(root, 'locales', 'en');
  if (!fs.existsSync(enDir)) return [];
  const written = [];
  for (const file of fs.readdirSync(enDir).filter((f) => f.endsWith('.json') && f[0] !== '_')) {
    const data = JSON.parse(fs.readFileSync(path.join(enDir, file), 'utf8'));
    for (const kind of KINDS) {
      const out = path.join(root, 'locales', 'pseudo', kind, file);
      fs.mkdirSync(path.dirname(out), { recursive: true });
      fs.writeFileSync(out, `${JSON.stringify(pseudoCatalog(data, kind), null, 2)}\n`);
      written.push(path.relative(root, out));
    }
  }
  return written;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const files = generatePseudo(process.cwd());
  console.log(`i18n:pseudo wrote ${files.length} file(s) under locales/pseudo/`);
}
