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
// Declarations here keep their own priority: !important inside @keyframes is ignored by engines,
// and @font-face / @property / @page descriptors are not cascaded declarations.
const NO_IMPORTANT =
  /^(-webkit-)?(keyframes|font-face|property|counter-style|font-feature-values|page)$/i;
// At-rules the light pipeline cannot rewrite faithfully. The build fails instead of emitting CSS
// that silently behaves differently from the shadow variant.
const UNSUPPORTED_AT = {
  import: '@import cannot be hoisted into @layer dq; import the file from JS or inline it',
  layer: 'the pipeline owns layering; do not use @layer in component CSS',
  scope: '@scope is not used (see README, mount modes)',
  namespace: '@namespace is not supported',
  nest: 'nested CSS (@nest) is not supported; write flat rules',
  charset: '@charset is not supported; files are UTF-8',
};
const UNSUPPORTED_SELECTOR = [
  [/:host-context\b/, ':host-context cannot be rewritten for light DOM'],
  [/::slotted\b/, '::slotted has no light-DOM equivalent'],
  [/&/, 'nested CSS (&) is not supported; write flat rules'],
  [/(^|[\s,>+~(])(html|body|:root)(?![\w-])/i, 'selectors on html, body or :root cannot be scoped'],
];

/** @param {import('postcss').ChildNode} node */
const inNoImportant = (node) => {
  /** @type {any} */
  let p = node.parent;
  for (; p; p = p.parent) {
    if (p.type === 'atrule' && NO_IMPORTANT.test(p.name)) return true;
  }
  return false;
};

/** Index of the `)` matching the `(` at `open`, skipping strings. @param {string} s @param {number} open */
function matchParen(s, open) {
  let depth = 0;
  let quote = '';
  for (let i = open; i < s.length; i += 1) {
    const c = s[i];
    if (quote) {
      if (c === '\\') i += 1;
      else if (c === quote) quote = '';
    } else if (c === '"' || c === "'") quote = c;
    else if (c === '(') depth += 1;
    else if (c === ')' && (depth -= 1) === 0) return i;
  }
  throw new Error(`unbalanced parentheses in selector: ${s}`);
}

/** @param {string} args */
const hasTopLevelComma = (args) => postcss.list.comma(args).length > 1;

/** `:host`, `:host(args)` and what follows, mapped to the draqen-app element. @param {string} s */
function hostSelector(s) {
  const tail = s.slice(':host'.length);
  if (/^[\w-]/.test(tail)) throw new Error(`unsupported host selector: ${s}`);
  let head = HOST_TAG;
  let rest = tail;
  if (tail.startsWith('(')) {
    const close = matchParen(tail, 0);
    const args = tail.slice(1, close).trim();
    head += hasTopLevelComma(args) ? `:is(${args})` : args;
    rest = tail.slice(close + 1);
  }
  if (rest.includes(':host')) throw new Error(`more than one :host in selector: ${s}`);
  if (/^\s*[>+~]/.test(rest)) return `${head} ${rest.trim()}`;
  if (/^\s/.test(rest)) {
    const inner = rest.trim();
    return `${head} ${inner.startsWith(ROOT) ? '' : `${ROOT} `}${inner}`;
  }
  return head + rest;
}

/** Selectors that already point at the app root or the host element. @param {string} s */
const isScoped = (s) =>
  s === ROOT ||
  s === HOST_TAG ||
  [' ', '.', ':', '['].some((c) => s.startsWith(ROOT + c)) ||
  [' ', '['].some((c) => s.startsWith(HOST_TAG + c));

/** @param {string} sel one selector of a rule */
export function lightSelector(sel) {
  const s = sel.trim();
  for (const [re, why] of UNSUPPORTED_SELECTOR)
    if (/** @type {RegExp} */ (re).test(s)) throw new Error(`${why}: ${s}`);
  const host = s.indexOf(':host');
  if (host > 0) throw new Error(`:host must start the selector: ${s}`);
  if (host === 0) return hostSelector(s);
  return isScoped(s) ? s : `${ROOT} ${s}`;
}

/** Throws on constructs the light variants cannot represent. @param {import('postcss').Root} root */
export function assertSupported(root) {
  root.walkAtRules((at) => {
    const why = /** @type {Record<string, string>} */ (UNSUPPORTED_AT)[at.name.toLowerCase()];
    if (why) throw at.error(why);
  });
  root.walkRules((rule) => {
    /** @type {any} */
    let p = rule.parent;
    for (; p; p = p.parent)
      if (p.type === 'rule') throw rule.error('nested CSS is not supported; write flat rules');
  });
}

/** PostCSS plugin: shadow source -> light-DOM source. @param {{layer: boolean}} opts */
export const lightPlugin = ({ layer }) =>
  /** @type {import('postcss').Plugin} */ ({
    postcssPlugin: 'dq-light',
    Once(root, { AtRule }) {
      assertSupported(root);
      root.walkRules((rule) => {
        if (inNoImportant(rule)) return;
        try {
          rule.selectors = rule.selectors.map(lightSelector);
        } catch (e) {
          throw rule.error(e instanceof Error ? e.message : String(e));
        }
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
