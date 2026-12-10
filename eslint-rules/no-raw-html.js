// Flags every way of inserting an HTML string outside `src/platform/sanitize` (F26-U42, design-system 6.14):
// the JSX prop and object key `dangerouslySetInnerHTML`, assignments to `.innerHTML` / `.outerHTML`,
// and calls of `insertAdjacentHTML`, `setHTMLUnsafe`, `document.write` and `document.writeln`.
// Reads of `.innerHTML` are fine. Use `setSanitizedHtml` or `sanitizeHtml` from '@/platform/sanitize'.
//
// Limits (syntactic): an aliased method (`const w = el.insertAdjacentHTML`) or a computed key built at
// run time (`el[name] = html`) is not followed; a string-literal key (`el['innerHTML']`) is.
const SINKS = new Set(['innerHTML', 'outerHTML']);
const CALLS = new Set(['insertAdjacentHTML', 'setHTMLUnsafe']);
const WRITES = new Set(['write', 'writeln']);

const keyName = (m) => {
  if (!m.computed) return m.property.name;
  return m.property.type === 'Literal' ? String(m.property.value) : undefined;
};

/** @type {import('eslint').Rule.RuleModule} */
export default {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      raw: "Raw HTML insertion ({{ what }}) is only allowed inside platform/sanitize. Use setSanitizedHtml or sanitizeHtml from '@/platform/sanitize'.",
    },
  },
  create(context) {
    const report = (node, what) => context.report({ node, messageId: 'raw', data: { what } });
    return {
      JSXAttribute(node) {
        if (node.name.name === 'dangerouslySetInnerHTML') report(node, 'dangerouslySetInnerHTML');
      },
      Property(node) {
        const k = node.key;
        const name = node.computed
          ? k.type === 'Literal'
            ? k.value
            : undefined
          : (k.name ?? k.value);
        if (name === 'dangerouslySetInnerHTML') report(node, 'dangerouslySetInnerHTML');
      },
      AssignmentExpression(node) {
        const t = node.left;
        if (t.type === 'MemberExpression' && SINKS.has(keyName(t))) report(node, keyName(t));
      },
      CallExpression(node) {
        const f = node.callee.type === 'ChainExpression' ? node.callee.expression : node.callee;
        if (f.type !== 'MemberExpression') return;
        const name = keyName(f);
        if (CALLS.has(name)) report(node, name);
        else if (WRITES.has(name) && f.object.name === 'document') report(node, `document.${name}`);
      },
    };
  },
};
