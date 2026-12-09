// Generates src/platform/theme/tokens.css from tokens.json. `--check` fails when the committed file is stale.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import prettier from 'prettier';
import { buildTokensCss } from './tokens-lib.mjs';

const dir = new URL('../src/platform/theme/', import.meta.url);
const json = fileURLToPath(new URL('tokens.json', dir));
const out = fileURLToPath(new URL('tokens.css', dir));

export async function render() {
  const css = buildTokensCss(JSON.parse(fs.readFileSync(json, 'utf8')));
  return prettier.format(css, { filepath: out, ...(await prettier.resolveConfig(out)) });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const css = await render();
  if (process.argv.includes('--check')) {
    if (!fs.existsSync(out) || fs.readFileSync(out, 'utf8') !== css) {
      console.error('tokens.css is stale: run `npm run gen:tokens` and commit the result');
      process.exit(1);
    }
    console.log('tokens.css is up to date');
  } else {
    fs.writeFileSync(out, css);
    console.log(`tokens.css written (${css.length} bytes)`);
  }
}
