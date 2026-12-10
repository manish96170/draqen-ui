// Regenerates THIRD-PARTY-NOTICES.md from package-lock.json (`dev` flag decides the table).
// `--check` fails when the committed file no longer matches the lockfile. Hand-curated inputs
// (copyright lines, packages without a licence field) live in scripts/notices-data.json.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = (/** @type {string} */ f) => fileURLToPath(new URL(`../${f}`, import.meta.url));
const NOTE = 'see LICENSE in the package';

/** @param {Record<string, any>} lock @param {{ copyright: Record<string, string>, licence: Record<string, string> }} data */
export function buildNotices(lock, data) {
  /** @type {Map<string, { name: string, version: string, licence: string, dev: boolean }>} */
  const seen = new Map();
  for (const [path, p] of Object.entries(lock.packages)) {
    if (!path || p.link) continue;
    const name = p.name ?? path.replace(/^.*node_modules\//, '');
    const key = `${name}@${p.version}`;
    const licence =
      typeof p.license === 'string'
        ? p.license
        : (data.licence[name] ?? 'UNVERIFIED (no licence field)');
    const prev = seen.get(key);
    seen.set(key, {
      name,
      version: p.version,
      licence,
      dev: Boolean(p.dev) && (prev?.dev ?? true),
    });
  }
  const all = [...seen.values()].sort(
    (a, b) => a.name.localeCompare(b.name) || a.version.localeCompare(b.version),
  );
  const runtime = all.filter((e) => !e.dev);
  const dev = all.filter((e) => e.dev);
  const row = (/** @type {typeof all[number]} */ e) =>
    `| ${e.name} | ${e.version} | ${e.licence} | ${data.copyright[e.name] ?? NOTE} |`;
  const drow = (/** @type {typeof all[number]} */ e) =>
    `| ${e.name} | ${e.version} | ${e.licence} |`;
  return [
    '# Third-party notices: draqen-ui',
    '',
    `Generated from package-lock.json by scripts/gen-third-party-notices.mjs (\`npm run gen:notices\`; CI runs \`npm run check:notices\`). ${runtime.length} runtime and ${dev.length} dev-only distinct name/version entries. The \`dev\` flag of the lockfile decides the table; a build tool that a runtime package lists as a dependency or optional peer can appear under runtime without being in the shipped bundle. Licence strings come from the lockfile \`license\` fields (npm registry metadata); entries without one are read by hand in scripts/notices-data.json.`,
    '',
    "Each component stays under its own licence; the Draqen Commercial Licence (see LICENSE) does not apply to them. Full licence texts are in each package's own LICENSE file (`node_modules/<name>/`). Copyright lines come from those files for packages listed in scripts/notices-data.json; other entries point to the package LICENSE file.",
    '',
    'Attributions required (permissive licences): MIT and ISC (keep the copyright and permission notice), BSD-2/3-Clause (reproduce the notice and conditions in documentation for binary or bundled redistribution), Apache-2.0 (keep the licence and any NOTICE), Unlicense (none), 0BSD (none). Weak copyleft: none at runtime (dompurify is offered under MPL-2.0 OR Apache-2.0 and is used under Apache-2.0); axe-core (MPL-2.0) is dev only and not shipped.',
    '',
    '## Runtime dependencies (shipped)',
    '',
    '| Package | Version | Licence | Copyright line |',
    '|---|---|---|---|',
    ...runtime.map(row),
    '',
    '## Development and build tooling (not shipped in runtime bundles)',
    '',
    '| Package | Version | Licence |',
    '|---|---|---|',
    ...dev.map(drow),
    '',
  ].join('\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const read = (/** @type {string} */ f) => JSON.parse(fs.readFileSync(here(f), 'utf8'));
  const text = buildNotices(read('package-lock.json'), read('scripts/notices-data.json'));
  const out = here('THIRD-PARTY-NOTICES.md');
  if (process.argv.includes('--check')) {
    if (fs.readFileSync(out, 'utf8') !== text) {
      console.error(
        'THIRD-PARTY-NOTICES.md is stale: run `npm run gen:notices` and commit the result',
      );
      process.exit(1);
    }
    console.log('THIRD-PARTY-NOTICES.md is up to date');
  } else {
    fs.writeFileSync(out, text);
    console.log('THIRD-PARTY-NOTICES.md written');
  }
}
