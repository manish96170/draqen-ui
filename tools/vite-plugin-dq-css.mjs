// `import variants from './x.css?dq'` -> { shadow, layered, plain } minified CSS strings (see dq-css.mjs).
import fs from 'node:fs';
import { transformWithEsbuild } from 'vite';
import { buildVariants } from './dq-css.mjs';

const PREFIX = '\0dq-css:';
const SUFFIX = '.js';

/** @param {string} css @param {string} file */
const minify = async (css, file) =>
  (await transformWithEsbuild(css, file, { loader: 'css', minify: true })).code.trim();

/** @param {Record<string, string>} out */
export function serializeVariants(out) {
  // Share the identical light CSS and expand repeated priority markers before either variant is used.
  if (!out.plain.includes('\u0001') && out.layered === `@layer dq{${out.plain}}`)
    return `const plain = ${JSON.stringify(out.plain.replaceAll('!important', '\u0001'))}.replaceAll('\\u0001', '!important'); export default { shadow: ${JSON.stringify(out.shadow)}, layered: '@layer dq{' + plain + '}', plain };`;
  return `export default ${JSON.stringify(out)};`;
}

/** @returns {import('vite').Plugin} */
export function dqCss() {
  return {
    name: 'dq-css',
    enforce: 'pre',
    async resolveId(source, importer) {
      if (!source.endsWith('.css?dq')) return null;
      const resolved = await this.resolve(source.slice(0, -3), importer, { skipSelf: true });
      return resolved ? `${PREFIX}${resolved.id}${SUFFIX}` : null;
    },
    async load(id) {
      if (!id.startsWith(PREFIX)) return null;
      const file = id.slice(PREFIX.length, -SUFFIX.length);
      this.addWatchFile(file);
      const variants = await buildVariants(fs.readFileSync(file, 'utf8'), file);
      /** @type {Record<string, string>} */
      const out = {};
      for (const [k, v] of Object.entries(variants)) out[k] = await minify(v, file);
      return serializeVariants(out);
    },
  };
}
