import { RuleTester } from 'eslint';
import { describe, it } from 'vitest';
import rule from './ime-safe-enter.js';

RuleTester.describe = describe;
RuleTester.it = it;

new RuleTester({ languageOptions: { ecmaVersion: 2023, sourceType: 'module' } }).run(
  'ime-safe-enter',
  rule,
  {
    valid: [
      'if (e.key === "Escape") close();',
      'if (e.key === "a") x();',
      'const k = { enter: 1 }; if (name === "Enter") y();',
      'switch (e.key) { case "Escape": break; }',
      'onEnter(e)',
    ],
    invalid: [
      { code: 'if (e.key === "Enter") submit();', errors: 1 },
      { code: 'function f(e) { if (e.key !== "Enter") return; }', errors: 1 },
      { code: 'if ("Enter" === ev.key) go();', errors: 1 },
      { code: 'if (e.keyCode === 13) go();', errors: 1 },
      { code: 'if (e.which == 13) go();', errors: 1 },
      { code: 'switch (e.key) { case "Enter": go(); }', errors: 1 },
    ],
  },
);
