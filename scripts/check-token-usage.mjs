// `npm run check:token-usage`: component CSS must take colours and text sizes from --dq-* tokens.
// Flags hard-coded colours (hex, colour functions, named colours) and `font-size`/`line-height` in px
// in every stylesheet under src except tokens.* files. Exceptions: scripts/token-usage-allowlist.json.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import postcss from 'postcss';

const NAMED = [
  'white',
  'black',
  'red',
  'green',
  'blue',
  'gray',
  'grey',
  'silver',
  'maroon',
  'purple',
  'fuchsia',
  'lime',
  'olive',
  'yellow',
  'navy',
  'teal',
  'aqua',
  'orange',
  'pink',
  'brown',
  'cyan',
  'magenta',
  'gold',
  'indigo',
  'violet',
  'crimson',
  'coral',
  'salmon',
  'tan',
  'beige',
  'ivory',
  'khaki',
];
const HEX = /#[0-9a-f]{3,8}\b/i;
const FN = /\b(rgb|rgba|hsl|hsla|hwb|lab|lch|oklab|oklch|color|color-mix)\(/i;
const NAME = new RegExp(`(^|[\\s,(])(${NAMED.join('|')})(?![\\w-])`, 'i');
const PX_TEXT = /^(font-size|line-height)$/i;

/**
 * @param {string} css @param {string} file
 * @param {{ file: string, match: string }[]} [allow]
 * @returns {string[]}
 */
export function findViolations(css, file, allow = []) {
  /** @type {string[]} */
  const out = [];
  postcss.parse(css, { from: file }).walkDecls((d) => {
    const value = d.value.replace(/var\(--[\w-]+\)/g, '');
    if (allow.some((a) => a.file === file && value.includes(a.match))) return;
    const where = `${file}:${d.source?.start?.line ?? '?'}`;
    if (hardCodedColour(d.prop, value))
      out.push(`${where}: hard-coded colour in "${d.prop}: ${d.value}", use a --dq-* token`);
    if (PX_TEXT.test(d.prop) && /\d(\.\d+)?px\b/i.test(value))
      out.push(
        `${where}: "${d.prop}: ${d.value}" in px, use a --dq-text-* / --dq-leading-* token (rem)`,
      );
  });
  return out;
}

/** @param {string} prop @param {string} value */
function hardCodedColour(prop, value) {
  if (HEX.test(value) || FN.test(value)) return true;
  const colourProp = prop.startsWith('--')
    ? /color|bg|border/.test(prop)
    : /color|background|border|outline|fill|stroke|shadow/.test(prop);
  return colourProp && NAME.test(value);
}

/** @param {string} dir @returns {string[]} */
export const cssFiles = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return cssFiles(p);
    return e.name.endsWith('.css') && !e.name.startsWith('tokens.') ? [p] : [];
  });

function main() {
  const allow = JSON.parse(
    fs.readFileSync(new URL('token-usage-allowlist.json', import.meta.url), 'utf8'),
  ).entries;
  const files = cssFiles('src');
  const problems = files.flatMap((f) => findViolations(fs.readFileSync(f, 'utf8'), f, allow));
  if (problems.length) {
    console.error(problems.join('\n'));
    process.exit(1);
  }
  console.log(`token usage ok: ${files.length} stylesheets`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
