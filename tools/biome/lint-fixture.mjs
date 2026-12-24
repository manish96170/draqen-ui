// Runs the repository's Biome config over in-memory sample files, so tests can assert which rules fire.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const BIN = path.join(ROOT, 'node_modules/.bin/biome');

/**
 * Writes the files into a throw-away project that carries biome.json and the .grit plugins, lints it once
 * and returns the messages per file. `files` keys are project-relative paths, so path overrides apply.
 * @param {Record<string, string>} files
 * @returns {Record<string, string[]>}
 */
export function lintFiles(files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dq-biome-'));
  try {
    fs.copyFileSync(path.join(ROOT, 'biome.json'), path.join(dir, 'biome.json'));
    fs.cpSync(path.join(ROOT, 'tools/biome'), path.join(dir, 'tools/biome'), { recursive: true });
    for (const [rel, code] of Object.entries(files)) {
      fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
      fs.writeFileSync(path.join(dir, rel), code);
    }
    let out = '';
    try {
      out = execFileSync(BIN, ['lint', '--reporter=json', '--max-diagnostics=none', '.'], {
        cwd: dir,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
      });
    } catch (e) {
      out = /** @type {{ stdout?: string }} */ (e).stdout ?? '';
    }
    /** @type {Record<string, string[]>} */
    const result = Object.fromEntries(Object.keys(files).map((f) => [f, []]));
    for (const d of JSON.parse(out).diagnostics) {
      const file = d.location?.path;
      if (file in result) result[file].push(`${d.category}: ${d.message}`);
    }
    return result;
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

/** @param {Record<string, string>} files @param {RegExp} message @returns {Record<string, number>} count of matching diagnostics per file */
export function countMatching(files, message) {
  return Object.fromEntries(
    Object.entries(lintFiles(files)).map(([f, msgs]) => [
      f,
      msgs.filter((m) => message.test(m)).length,
    ]),
  );
}
