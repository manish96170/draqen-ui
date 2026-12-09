// Split from check-i18n.mjs so the registry generator can import it without a cycle.
import fs from 'node:fs';
import path from 'node:path';

/**
 * Namespace ownership is derived, not listed: a feature owns the namespaces in its feature.js `i18n`
 * field; any other locales/en/<ns>.json belongs to the platform. A declared namespace needs its en file.
 * @param {string} root repository root
 * @param {Map<string, string>} owners namespace -> feature id
 * @param {string[]} errors
 */
export function checkOwnership(root, owners, errors) {
  for (const [ns, feature] of [...owners].sort()) {
    if (!fs.existsSync(path.join(root, 'locales', 'en', `${ns}.json`))) {
      errors.push(
        `namespace "${ns}" declared by feature "${feature}" has no locales/en/${ns}.json`,
      );
    }
  }
}
