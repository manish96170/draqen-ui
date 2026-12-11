// @ts-check
// Impact-based test selection (docs repo: docs/build/CI-IMPACT-AND-SCHEDULED-FULL.md). A pull request runs what its
// change can affect; every other event runs everything. The selector is conservative: a path it cannot map, an import
// it cannot resolve or any error makes the plan FULL. The command never fails: an error is answered with FULL.
// Usage: node tools/ci/impact.mjs --event E --base SHA --head SHA [--labels a,b] [--title T] [--mode select|shadow|full]
//        [--plan file] [--output $GITHUB_OUTPUT] [--summary $GITHUB_STEP_SUMMARY]
import { execFileSync } from 'node:child_process';
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decide, markdown, outputsOf } from './impact/decide.mjs';
import { fullPlan } from './impact/rules.mjs';

/** @param {string[]} args */
const git = (args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const nul = (/** @type {string} */ s) => s.split('\0').filter(Boolean);

/** @param {string[]} argv @returns {Record<string, string>} */
function parseArgs(argv) {
  /** @type {Record<string, string>} */
  const o = {};
  for (let k = 0; k < argv.length; k += 2) o[argv[k].replace(/^--/, '')] = argv[k + 1] ?? '';
  return o;
}

/** @param {Record<string, string>} a @returns {{d: ReturnType<typeof decide>, changed: string[]}} */
function run(a) {
  const files = nul(git(['ls-files', '-z']));
  let changed = /** @type {string[]} */ ([]);
  let messages = '';
  if (a.event === 'pull_request') {
    if (!a.base) throw new Error('pull request without a base commit');
    const head = a.head || 'HEAD';
    changed = nul(git(['diff', '--name-only', '-z', '--no-renames', `${a.base}...${head}`]));
    messages = git(['log', '--format=%B', `${a.base}..${head}`]);
  }
  const read = (/** @type {string} */ p) => readFileSync(p, 'utf8');
  return {
    d: decide({
      event: a.event ?? '',
      mode: a.mode,
      labels: a.labels,
      title: a.title,
      messages,
      files,
      changed,
      read,
    }),
    changed,
  };
}

/** @param {string[]} argv */
export function main(argv) {
  const a = parseArgs(argv);
  /** @type {ReturnType<typeof decide>} */
  let d;
  let changed = /** @type {string[]} */ ([]);
  try {
    ({ d, changed } = run(a));
  } catch (e) {
    const plan = fullPlan(
      `selector error (${e instanceof Error ? e.message.split('\n')[0] : String(e)}): running everything`,
    );
    d = { computed: plan, effective: plan, mode: 'full' };
  }
  const computed = JSON.stringify({
    ...outputsOf(d.computed),
    reasons: d.computed.reasons,
    files: changed,
  });
  const out = { ...outputsOf(d.effective), mode: d.mode, computed };
  if (a.output)
    appendFileSync(
      a.output,
      Object.entries(out)
        .map(([k, v]) => `${k}=${v}\n`)
        .join(''),
    );
  else console.log(out);
  const md = markdown(d, a.event ?? '', changed);
  if (a.summary) appendFileSync(a.summary, md);
  else console.log(md);
  if (a.plan) writeFileSync(a.plan, computed + '\n');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  main(process.argv.slice(2));
