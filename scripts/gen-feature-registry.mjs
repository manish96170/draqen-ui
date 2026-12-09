// Generates src/features/index.generated.js from src/features/*/feature.js (F26 9.1).
//   node scripts/gen-feature-registry.mjs [--root <dir>]          write the file (npm run gen:registry)
//   node scripts/gen-feature-registry.mjs --check [--root <dir>]  validate only (npm run check:registry)
// The generated file is NOT committed (git-ignored): npm pre-scripts, `prepare` and the vitest global setup
// regenerate it. Validation: duplicate ids, route ids or paths, navItem ids, shortcut chords, i18n namespaces,
// ambiguous route paths, and a locales/en/<ns>.json for every declared namespace.
import fs from 'node:fs';
import path from 'node:path';
import * as nodeModule from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { defineFeature } from '../src/platform/features/defineFeature.js';
import { checkFeatures } from '../src/platform/features/registry.js';
import { checkOwnership } from './i18n-ownership.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = 'index.generated.js';
const HEADER =
  '// generated: do not edit. Source: src/features/*/feature.js. Regenerate with `npm run gen:registry`.\n' +
  '// Features are in id order. Features with `dev: true` are listed in devFeatureLoaders, dev builds only.\n';

/** Node cannot resolve the `@/` alias features use; `@/platform` maps to the light defineFeature module. */
/** @param {string} spec */
const alias = (spec) =>
  spec === '@/platform' ? 'platform/features/defineFeature.js' : spec.slice(2);

// Node 22.12 (pinned in .tool-versions) only has the async register(); 22.15+ has registerHooks().
const HOOK = `let src;
export const initialize = (d) => { src = d.src; };
export const resolve = (spec, ctx, next) =>
  spec.startsWith('@/') ? next(new URL((${alias})(spec), src).href, ctx) : next(spec, ctx);`;

/** @param {string} srcDir */
export function installAlias(srcDir) {
  const src = pathToFileURL(srcDir + path.sep).href;
  if (typeof nodeModule.registerHooks === 'function') {
    const resolve = (
      /** @type {string} */ spec,
      /** @type {any} */ ctx,
      /** @type {Function} */ next,
    ) => (spec.startsWith('@/') ? next(new URL(alias(spec), src).href, ctx) : next(spec, ctx));
    return nodeModule.registerHooks({ resolve });
  }
  const url = 'data:text/javascript,' + encodeURIComponent(HOOK);
  nodeModule.register(url, { parentURL: import.meta.url, data: { src } });
}

/** @param {string} featuresDir @returns {string[]} folder names that contain a feature.js, sorted */
export function featureFolders(featuresDir) {
  return fs
    .readdirSync(featuresDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && fs.existsSync(path.join(featuresDir, d.name, 'feature.js')))
    .map((d) => d.name)
    .sort();
}

/** @param {string} featuresDir @returns {Promise<{ features: any[], errors: string[] }>} */
export async function loadFeatures(featuresDir) {
  const features = [];
  const errors = [];
  for (const folder of featureFolders(featuresDir)) {
    const where = `src/features/${folder}/feature.js`;
    try {
      const mod = await import(pathToFileURL(path.join(featuresDir, folder, 'feature.js')).href);
      if (!mod.default)
        throw new Error('no default export (use `export default defineFeature({...})`)');
      const feature = defineFeature(mod.default);
      if (feature.id !== folder)
        throw new Error(`id "${feature.id}" must equal the folder name "${folder}"`);
      features.push(feature);
    } catch (e) {
      errors.push(`${where}: ${/** @type {Error} */ (e).message}`);
    }
  }
  return { features, errors };
}

/** @param {readonly { id: string, dev: boolean }[]} features sorted by id */
export function renderRegistry(features) {
  const prod = features.filter((f) => !f.dev);
  const dev = features.filter((f) => f.dev);
  const name = (/** @type {{ id: string }} */ f) => 'f_' + f.id.replace(/\W/g, '_');
  const lines = [HEADER];
  for (const f of prod) lines.push(`import ${name(f)} from './${f.id}/feature.js';`);
  lines.push(
    '',
    '/** @type {ReadonlyArray<import("../platform/features/defineFeature.js").Feature>} */',
  );
  lines.push(`export const features = [${prod.map(name).join(', ')}];`, '');
  lines.push(
    '/** Example and fixture features: loaded in dev builds only, absent from production bundles. */',
  );
  const loaders = dev.map((f) => `() => import('./${f.id}/feature.js')`).join(', ');
  lines.push(`export const devFeatureLoaders = import.meta.env.DEV ? [${loaders}] : [];`, '');
  return lines.join('\n');
}

/** @returns {Promise<{ source: string, errors: string[] }>} */
/** @param {Map<string, string>} owners @param {{ id: string, i18n: readonly string[] }[]} features */
function collectOwners(owners, features) {
  for (const f of features) for (const ns of f.i18n) owners.set(ns, f.id);
  return owners;
}

/** @param {string} root repository root @returns {Promise<Map<string, string>>} namespace -> feature id */
export async function loadOwners(root = ROOT) {
  installAlias(path.join(root, 'src'));
  const { features } = await loadFeatures(path.join(root, 'src', 'features'));
  return collectOwners(new Map(), features);
}

/** @param {string} [root] repository root @returns {Promise<{ source: string, errors: string[] }>} */
export async function buildRegistry(root = ROOT) {
  const { features, errors } = await loadFeatures(path.join(root, 'src', 'features'));
  errors.push(...checkFeatures(features));
  checkOwnership(root, collectOwners(new Map(), features), errors);
  return { source: renderRegistry(features), errors };
}

/** @param {string[]} argv */
async function main(argv) {
  const i = argv.indexOf('--root');
  const root = i >= 0 ? path.resolve(argv[i + 1]) : ROOT;
  installAlias(path.join(ROOT, 'src'));
  const { source, errors } = await buildRegistry(root);
  if (errors.length) {
    console.error(`feature registry: ${errors.length} problem(s)\n- ${errors.join('\n- ')}`);
    return 1;
  }
  if (argv.includes('--check')) return 0;
  const file = path.join(root, 'src', 'features', OUT);
  const same = fs.existsSync(file) && fs.readFileSync(file, 'utf8') === source;
  if (!same) fs.writeFileSync(file, source);
  console.log(`src/features/${OUT}: ${same ? 'unchanged' : 'written'}`);
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = await main(process.argv.slice(2));
}
