// @ts-check
// Selection rules: the plan of a change set. Conservative: whatever it cannot map runs everything.
import path from 'node:path';
import { buildGraph, impactedBy } from './graph.mjs';
import {
  AREA_SPECS,
  BUILD_ONLY,
  LOCALE_TESTS,
  PATH_TESTS,
  MAX_UNIT_FILES,
  SAFE_PATH,
  SHARED,
  SMOKE_SPECS,
  fullPlan,
  isDoc,
  isSpec,
  isTest,
  lintOnlyPlan,
} from './rules.mjs';

const plural = (/** @type {number} */ n, /** @type {string} */ w) =>
  `${n} ${w}${n === 1 ? '' : 's'}`;

/** The first reason a change set is FULL on its paths alone, or ''. @param {string[]} changed */
function pathReason(changed) {
  const bad = changed.find((f) => !SAFE_PATH.test(f));
  if (bad) return `unusual path \`${bad}\` (cannot be passed safely): running everything`;
  const shared = [];
  for (const f of changed) {
    const hit = SHARED.find(([re]) => re.test(f));
    if (hit) shared.push(`${f} (${hit[1]})`);
  }
  if (!shared.length) return '';
  return `shared infrastructure changed: ${shared.slice(0, 5).join(', ')}${shared.length > 5 ? ', ...' : ''}`;
}

/**
 * Unit tests of the changed directories plus those of every transitive importer.
 * @param {{files: string[], src: string[], impacted: Set<string>}} c
 */
function unitTests({ files, src, impacted }) {
  const universe = new Set(files);
  /** @type {Set<string>} */
  const unit = new Set();
  for (const f of impacted)
    if (isTest(f) && /^(src|scripts|tools|eslint-rules)\//.test(f)) unit.add(f);
  for (const f of src) addDirectoryTests({ f, files, unit, universe });
  return [...unit].filter((t) => universe.has(t)).sort();
}

/** @param {{f: string, files: string[], unit: Set<string>, universe: Set<string>}} c */
function addDirectoryTests({ f, files, unit, universe }) {
  for (const [re, tests] of PATH_TESTS)
    if (re.test(f)) tests.filter((t) => universe.has(t)).forEach((t) => unit.add(t));
  if (f.startsWith('locales/')) {
    for (const t of files) if (isTest(t) && LOCALE_TESTS.some((p) => t.startsWith(p))) unit.add(t);
  } else if (isTest(f)) {
    unit.add(f);
  } else {
    const dir = path.posix.dirname(f);
    for (const t of files)
      if (isTest(t) && t.startsWith('src/') && t.startsWith(dir + '/')) unit.add(t);
  }
}

/** Specs of one changed file; null when the file has no mapping. @param {string} f @param {string[]} allSpecs */
function specsOfFile(f, allSpecs) {
  const area = AREA_SPECS.find(([re]) => re.test(f));
  if (area)
    return allSpecs.filter((s) =>
      area[1].some((p) => s === p || (p.endsWith('/') && s.startsWith(p))),
    );
  const feature = /^src\/features\/([^/]+)\//.exec(f);
  if (feature)
    return allSpecs.filter(
      (s) => s.startsWith(`e2e/tests/${feature[1]}/`) || SMOKE_SPECS.includes(s),
    );
  return null;
}

/**
 * Specs reached through the import graph plus the area map; `all` when something has no mapping.
 * @param {{files: string[], changed: string[], impacted: Set<string>, reasons: string[]}} c
 * @returns {{all: boolean, specs: string[]}}
 */
function e2eSpecsOf({ files, changed, impacted, reasons }) {
  const allSpecs = files.filter(isSpec).sort();
  const specs = new Set([...impacted].filter((f) => isSpec(f) && files.includes(f)));
  let all = false;
  for (const f of changed) {
    if (isDoc(f) || (isTest(f) && f.startsWith('src/'))) continue;
    if (f.startsWith('e2e/')) {
      if (!isSpec(f) && ![...specs].some((s) => impacted.has(s))) all = true;
      continue;
    }
    const mapped = specsOfFile(f, allSpecs);
    if (mapped) mapped.forEach((s) => specs.add(s));
    else {
      all = true;
      reasons.push(`e2e: \`${f}\` has no spec mapping: every spec on Chromium`);
    }
  }
  return {
    all: all || (specs.size > 0 && specs.size === allSpecs.length),
    specs: [...specs].sort(),
  };
}

/** Lint only, or lint plus build for a budget file. @param {string[]} docs @param {string[]} budget */
function docsPlan(docs, budget) {
  if (!budget.length)
    return lintOnlyPlan(`docs or markdown only (${plural(docs.length, 'file')}): lint only`);
  const reason = `size or perf budget changed (${budget.join(', ')}): build and size budget only, no unit or e2e selection change`;
  return { ...lintOnlyPlan(reason), runBuild: true };
}

/** Source, e2e and other files; markdown nobody imports is documentation. @param {string[]} changed @param {Map<string, Set<string>>} importers */
function partition(changed, importers) {
  const doc = (/** @type {string} */ f) => isDoc(f) && !importers.get(f)?.size;
  const src = changed.filter((f) => /^(src|locales)\//.test(f) && !doc(f));
  const e2e = changed.filter((f) => f.startsWith('e2e/') && !doc(f));
  return {
    src,
    e2e,
    rest: changed.filter((f) => !src.includes(f) && !e2e.includes(f) && !isDoc(f)),
  };
}

/** @param {string[]} unit @param {boolean} unitAll */
function unitReason(unit, unitAll) {
  if (unitAll)
    return `unit: ${unit.length} test files selected, above ${MAX_UNIT_FILES}: all unit tests`;
  if (unit.length)
    return `unit: ${plural(unit.length, 'test file')} (changed directories and importers)`;
  return 'unit: no test file in the changed directories or among the importers';
}

/** @param {{all: boolean, specs: string[]}} e */
function e2eReason(e) {
  if (e.all) return 'e2e: every spec on Chromium';
  return e.specs.length
    ? `e2e: ${plural(e.specs.length, 'spec file')} on Chromium`
    : 'e2e: no affected spec';
}

/**
 * The plan of a change set.
 * @param {{files: string[], changed: string[], read: (p: string) => string}} input files = every tracked file
 * @returns {import('./rules.mjs').Plan}
 */
export function selectPlan({ files, changed: all, read }) {
  const budget = all.filter((f) => BUILD_ONLY.test(f));
  const changed = all.filter((f) => !BUILD_ONLY.test(f));
  if (all.length === 0) return fullPlan('no changed files found: running everything');
  const why = pathReason(changed);
  if (why) return fullPlan(why);
  const { importers, incomplete } = buildGraph(files, read);
  const { src, e2e, rest } = partition(changed, importers);
  if (rest.length) return fullPlan(`unmapped path \`${rest[0]}\`: running everything`);
  if (!src.length && !e2e.length) return docsPlan(changed, budget);
  if (incomplete.length)
    return fullPlan(`import graph incomplete (${incomplete[0]}): running everything`);

  const impacted = impactedBy(importers, [...src, ...e2e]);
  /** @type {string[]} */
  const extra = [];
  const unit = unitTests({ files, src, impacted });
  const unitAll = unit.length > MAX_UNIT_FILES;
  const e2eScope = e2eSpecsOf({ files, changed, impacted, reasons: extra });
  return {
    full: false,
    runUnit: unitAll || unit.length > 0,
    runE2eSmoke: e2eScope.all || e2eScope.specs.length > 0,
    runE2eBrowsers: false,
    runBuild: true,
    unitScope: unitAll ? 'all' : unit.join(' '),
    e2eSpecs: e2eScope.all ? 'all' : e2eScope.specs.join(' '),
    reasons: [
      unitReason(unit, unitAll),
      ...extra,
      e2eReason(e2eScope),
      'lint, typecheck, build and size budget always run; Firefox and WebKit run on full runs only',
    ],
  };
}
