// Formats generated text with the repository's Biome config (the formatter the rest of the tree uses).
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BIN = path.join(ROOT, 'node_modules/.bin/biome');

/** @param {string} text @param {string} name file name that selects the language, e.g. `tokens.css` @returns {string} */
export function biomeFormat(text, name) {
  return execFileSync(BIN, ['format', `--stdin-file-path=${name}`], {
    cwd: ROOT,
    input: text,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
}
