// Build-time CSS pipeline for <draqen-app> (ADR-016 mount-mode policy). One plain-CSS source,
// three stylesheet variants, chosen at runtime by src/platform/shell/styles.js:
//   shadow : the source as written (host selectors work, nothing else leaks in).
//   layered: light DOM. Every selector is prefixed with `.dq-root`, every declaration is
//            `!important`, everything is wrapped in `@layer dq` (layered !important beats unlayered
//            host !important). `:host` is rewritten to the `draqen-app` element.
//   plain  : same as layered without the `@layer` block, for engines without CSSLayerBlockRule.
// Done on the PostCSS AST, never with string replaces: minifiers drop the last semicolon.
// `@scope` is deliberately not used: the `.dq-root` prefix gives the same result inside the browser
// floors, and CSSScopeRule is missing from most of them (see README, mount modes).
import postcss from 'postcss';

const ROOT = '.dq-root';
const HOST_TAG = 'draqen-app';
const LAYER = 'dq';
const NO_IMPORTANT =
  /^(-webkit-)?(keyframes|font-face|property|counter-style|font-feature-values)$/i;

/** @param {import('postcss').ChildNode} node */
const inNoImportant = (node) => {
  /** @type {any} */
  let p = node.parent;
  for (; p; p = p.parent) {
    if (p.type === 'atrule' && NO_IMPORTANT.test(p.name)) return true;
  }
  return false;
};

/** @param {string} sel one selector of a rule */
export function lightSelector(sel) {
  const s = sel.trim();
  if (s === ':host') return HOST_TAG;
  const fn = /^:host\((.*)\)(.*)$/s.exec(s);
  if (fn) return `${HOST_TAG}${fn[1]}${fn[2]}`;
  if (s.startsWith(':host ')) return `${HOST_TAG}${s.slice(5)}`;
  if (
    s === ROOT ||
    s.startsWith(`${ROOT} `) ||
    s.startsWith(`${ROOT}.`) ||
    s.startsWith(`${ROOT}:`)
  )
    return s;
  if (s === HOST_TAG || s.startsWith(`${HOST_TAG}[`) || s.startsWith(`${HOST_TAG} `)) return s;
  return `${ROOT} ${s}`;
}

/** PostCSS plugin: shadow source -> light-DOM source. @param {{layer: boolean}} opts */
export const lightPlugin = ({ layer }) =>
  /** @type {import('postcss').Plugin} */ ({
    postcssPlugin: 'dq-light',
    Once(root, { AtRule }) {
      root.walkRules((rule) => {
        if (inNoImportant(rule)) return;
        rule.selectors = rule.selectors.map(lightSelector);
      });
      root.walkDecls((decl) => {
        if (!inNoImportant(decl)) decl.important = true;
      });
      if (!layer) return;
      const wrap = new AtRule({ name: 'layer', params: LAYER });
      const rest = [...root.nodes];
      root.removeAll();
      wrap.append(rest);
      root.append(wrap);
    },
  });
lightPlugin.postcss = true;

/** @param {string} css @param {string} from */
export async function buildVariants(css, from) {
  /** @param {import('postcss').AcceptedPlugin[]} plugins */
  const run = async (plugins) => (await postcss(plugins).process(css, { from })).css;
  return {
    shadow: css,
    layered: await run([lightPlugin({ layer: true })]),
    plain: await run([lightPlugin({ layer: false })]),
  };
}
