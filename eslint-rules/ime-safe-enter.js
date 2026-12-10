// Flags raw Enter detection outside the IME-safe kit: `e.key === 'Enter'`, `e.code === 'Enter' | 'NumpadEnter'`,
// `keyCode === 13`, `case 'Enter'`, including `e?.key`. Enter that confirms an IME candidate must not submit:
// use `useImeSafeEnter` from '@/ui-kit'.
//
// Limits (syntactic, no type information): only members read off an event-like name are flagged
// (`e`, `ev`, `evt`, `event`, `*Event`, `nativeEvent`, `window.event`), so `item.key === 'Enter'` is ignored.
// A destructured `{ key }` or an alias such as `const k = e.key` is not followed.
const PROPS = new Set(['key', 'code', 'keyCode', 'which', 'charCode']);
const EVENT_NAME = /^(e|ev|evt|event|nativeEvent|.*Event)$/;
const ENTER = new Set(['Enter', 'NumpadEnter', 13]);

const isEnterLiteral = (n) => n?.type === 'Literal' && ENTER.has(n.value);
const unwrap = (n) => (n?.type === 'ChainExpression' ? n.expression : n);

function eventObject(o) {
  if (o?.type === 'Identifier') return EVENT_NAME.test(o.name);
  if (o?.type !== 'MemberExpression' || o.computed) return false;
  return (
    o.property.name === 'nativeEvent' || (o.object.name === 'window' && o.property.name === 'event')
  );
}

function keyRead(n) {
  const m = unwrap(n);
  if (m?.type !== 'MemberExpression' || m.computed) return false;
  return PROPS.has(m.property.name) && eventObject(unwrap(m.object));
}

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
        const { left, right } = node;
        if ((isEnterLiteral(right) && keyRead(left)) || (isEnterLiteral(left) && keyRead(right)))
          report(node);
      },
      SwitchCase(node) {
        if (isEnterLiteral(node.test) && keyRead(node.parent.discriminant)) report(node);
      },
    };
  },
};
