// `npm run check:contrast`: WCAG contrast for every declared token pair in every theme. Fails below
// AA (4.5:1 text, 3:1 non-text). Pure logic in checkContrast() so tests can feed it broken tokens.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { contrastRatio, MIN_TEXT, MIN_UI, parseHex } from '../src/platform/theme/color.js';
import { resolveTheme, THEMES } from './tokens-lib.mjs';

const dir = new URL('../src/platform/theme/', import.meta.url);
const readJson = (/** @type {string} */ f) => JSON.parse(fs.readFileSync(new URL(f, dir), 'utf8'));

/**
 * @param {Record<string, any>} tokens
 * @param {{ groups: { kind: 'text'|'ui', fg: string, on: string[], themes?: string[] }[] }} pairs
 * @returns {{ checked: number, failures: string[] }}
 */
export function checkContrast(tokens, pairs) {
  const failures = [];
  let checked = 0;
  for (const theme of THEMES) {
    const values = resolveTheme(tokens, theme);
    for (const g of pairs.groups) {
      if (g.themes && !g.themes.includes(theme)) continue;
      const min = g.kind === 'text' ? MIN_TEXT : MIN_UI;
      for (const bg of g.on) {
        const [fg, back] = [values[g.fg], values[bg]];
        if (!parseHex(fg ?? '') || !parseHex(back ?? '')) {
          failures.push(
            `${theme}: ${g.fg} on ${bg}: both must be opaque hex tokens (got ${fg}, ${back})`,
          );
          continue;
        }
        checked += 1;
        const ratio = contrastRatio(fg, back);
        if (ratio < min)
          failures.push(
            `${theme}: ${g.fg} (${fg}) on ${bg} (${back}) = ${ratio.toFixed(2)}:1, needs ${min}:1 (${g.kind})`,
          );
      }
    }
  }
  return { checked, failures };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { checked, failures } = checkContrast(
    readJson('tokens.json'),
    readJson('contrast-pairs.json'),
  );
  if (failures.length) {
    console.error(
      `contrast check failed (${failures.length} of ${checked + failures.length}):\n${failures.join('\n')}`,
    );
    process.exit(1);
  }
  console.log(`contrast check passed: ${checked} pair checks across ${THEMES.length} themes`);
}
