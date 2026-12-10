// Schema snapshot of the browser databases (F26 8.2.3).
//   node scripts/schema-snapshot.mjs                     write src/platform/sync/schema.snapshot.json (npm run schema:snapshot)
//   node scripts/schema-snapshot.mjs --check             fail when the committed snapshot differs from the code (npm run check:schema)
//   node scripts/schema-snapshot.mjs --check --base REF [--head REF]
//                                                        also fail when stores, indexes or adapter shapes changed against the
//                                                        merge-base of REF and the head (default HEAD) and the database version
//                                                        in schema-version.js was not raised
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import prettier from 'prettier';
import { ADAPTER_SHAPES, MAIN_SCHEMA, QUEUE_SCHEMA } from '../src/platform/sync/engine/schema.js';

const REL = 'src/platform/sync/schema.snapshot.json';
const out = fileURLToPath(new URL(`../${REL}`, import.meta.url));

/** @param {Record<string, any>} o */
const sorted = (o) =>
  Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));

/** @param {import('../src/platform/sync/engine/schema.js').SchemaDef} schema */
function describeDb(schema) {
  const stores = Object.entries(schema.stores).map(([name, def]) => [
    name,
    {
      keyPath: def.keyPath,
      autoIncrement: Boolean(def.autoIncrement),
      indexes: sorted(
        Object.fromEntries(
          Object.entries(def.indexes ?? {}).map(([ix, d]) => [
            ix,
            { keyPath: d.keyPath, unique: Boolean(d.unique), multiEntry: Boolean(d.multiEntry) },
          ]),
        ),
      ),
    },
  ]);
  return { version: schema.version, stores: sorted(Object.fromEntries(stores)) };
}

/** The snapshot of the code as it is now. */
export function buildSnapshot() {
  return {
    databases: { main: describeDb(MAIN_SCHEMA), queue: describeDb(QUEUE_SCHEMA) },
    shapes: sorted({ ...ADAPTER_SHAPES }),
  };
}

/**
 * Compares the snapshot of this branch with the one of the base. A changed layout (or, for `main`, a changed
 * adapter shape) needs a higher version, because `onupgradeneeded` only runs on a version bump.
 * @param {any} base @param {any} next @returns {string[]} problems
 */
export function compareWithBase(base, next) {
  const problems = [];
  for (const [name, db] of Object.entries(next.databases)) {
    const before = base?.databases?.[name];
    if (!before) continue;
    const layout = (/** @type {any} */ d) =>
      JSON.stringify(d.stores) + (name === 'main' ? JSON.stringify(next.shapes) : '');
    const layoutBefore =
      JSON.stringify(before.stores) + (name === 'main' ? JSON.stringify(base.shapes ?? {}) : '');
    if (db.version < before.version)
      problems.push(`${name}: version went down (${before.version} -> ${db.version})`);
    else if (layout(db) !== layoutBefore && db.version === before.version)
      problems.push(
        `${name}: stores, indexes or adapter shapes changed but the version is still ${db.version}; bump it in src/platform/sync/schema-version.js`,
      );
  }
  return problems;
}

/** @param {unknown} json */
async function format(json) {
  return prettier.format(JSON.stringify(json), {
    filepath: out,
    ...(await prettier.resolveConfig(out)),
  });
}

/** The commit the branch forked from, so changes that landed on the base afterwards are not blamed on the branch. @param {string} base @param {string} head @returns {string} */
export function mergeBase(base, head) {
  return execFileSync('git', ['merge-base', base, head], { encoding: 'utf8' }).trim();
}

/** @param {string} ref @returns {any} */
export function readBase(ref) {
  try {
    return JSON.parse(
      execFileSync('git', ['show', `${ref}:${REL}`], {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      }),
    );
  } catch {
    return null;
  }
}

async function main() {
  const text = await format(buildSnapshot());
  if (!process.argv.includes('--check')) {
    fs.writeFileSync(out, text);
    console.log(`${REL} written`);
    return;
  }
  const problems = [];
  if (!fs.existsSync(out) || fs.readFileSync(out, 'utf8') !== text)
    problems.push(
      `${REL} is stale: run \`npm run schema:snapshot\` and commit it (bump the version first when a store or index changed)`,
    );
  const arg = (/** @type {string} */ flag) => process.argv[process.argv.indexOf(flag) + 1];
  if (process.argv.includes('--base')) {
    const fork = mergeBase(arg('--base'), process.argv.includes('--head') ? arg('--head') : 'HEAD');
    const base = readBase(fork);
    if (base) problems.push(...compareWithBase(base, JSON.parse(text)));
    else console.log(`no snapshot at ${fork}: nothing to compare`);
  }
  if (problems.length) {
    problems.forEach((p) => console.error(p));
    process.exit(1);
  }
  console.log('schema snapshot is up to date');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
