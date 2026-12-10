// Flags raw Enter detection (`e.key === 'Enter'`, `keyCode === 13`, `case 'Enter'`) outside the IME-safe kit.
// Enter that confirms an IME candidate must not submit: use `useImeSafeEnter` from '@/ui-kit'.
const KEY_PROPS = new Set(['keyCode', 'which', 'charCode']);

const isEnterLiteral = (n) => n?.type === 'Literal' && (n.value === 'Enter' || n.value === 13);
const propName = (n) => (n?.type === 'MemberExpression' && !n.computed ? n.property.name : null);

/** @type {import('eslint').Rule.RuleModule} */
export default {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      raw: "Raw Enter handling submits while an IME composition is active. Use useImeSafeEnter from '@/ui-kit'.",
    },
  },
  create(context) {
    const report = (node) => context.report({ node, messageId: 'raw' });
    return {
      BinaryExpression(node) {
        if (!['===', '==', '!==', '!='].includes(node.operator)) return;
        const [a, b] = [node.left, node.right];
        const prop = isEnterLiteral(b) ? propName(a) : isEnterLiteral(a) ? propName(b) : null;
        if (prop === 'key' || KEY_PROPS.has(prop)) report(node);
      },
      SwitchCase(node) {
        const d = node.parent.discriminant;
        if (isEnterLiteral(node.test) && (propName(d) === 'key' || KEY_PROPS.has(propName(d))))
          report(node);
      },
    };
  },
};
