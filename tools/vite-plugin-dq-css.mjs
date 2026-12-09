// `import variants from './x.css?dq'` -> { shadow, layered, plain } minified CSS strings (see dq-css.mjs).
import fs from 'node:fs';
import { transformWithEsbuild } from 'vite';
import { buildVariants } from './dq-css.mjs';

const PREFIX = '\0dq-css:';
const SUFFIX = '.js';

/** @param {string} css @param {string} file */
const minify = async (css, file) =>
  (await transformWithEsbuild(css, file, { loader: 'css', minify: true })).code.trim();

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
      return `export default ${JSON.stringify(out)};`;
    },
  };
}
