// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { countMatching } from './lint-fixture.mjs';

const RULE = /Raw Enter handling/;
const valid = [
  'if (e.key === "Escape") close();',
  'if (e.key === "a") x();',
  'const k = { enter: 1 }; if (name === "Enter") y();',
  'switch (e.key) { case "Escape": break; }',
  'onEnter(e)',
  'if (item.key === "Enter") pick();',
  'if (e.code === "KeyA") a();',
];
const invalid = [
  'if (e.key === "Enter") submit();',
  'function f(e) { if (e.key !== "Enter") return; }',
  'if ("Enter" === ev.key) go();',
  'if (e.keyCode === 13) go();',
  'if (e.which == 13) go();',
  'if (e.code === "Enter") go();',
  'if (event.code === "NumpadEnter") go();',
  'if (e?.key === "Enter") go();',
  'if (e.nativeEvent?.keyCode === 13) go();',
  'if (keyEvent.key === "Enter") go();',
  'switch (e?.code) { case "NumpadEnter": go(); }',
  'switch (e.key) { case "Enter": go(); }',
];
const name = (/** @type {number} */ i) => `src/platform/case-${i}.js`;
const files = (/** @type {string[]} */ list, dir = '') =>
  Object.fromEntries(list.map((c, i) => [dir ? `${dir}/case-${i}.js` : name(i), c]));

describe('ime-safe-enter (Biome plugin)', () => {
  it.each(valid.map((c, i) => [c, i]))('accepts %s', (_c, i) => {
    expect(countMatching(files(valid), RULE)[name(/** @type {number} */ (i))]).toBe(0);
  });

  it.each(invalid.map((c, i) => [c, i]))('reports exactly once: %s', (_c, i) => {
    expect(countMatching(files(invalid), RULE)[name(/** @type {number} */ (i))]).toBe(1);
  });

  it('is off inside src/ui-kit/ime', () => {
    const counts = countMatching(files(invalid, 'src/ui-kit/ime'), RULE);
    expect(Object.values(counts).every((n) => n === 0)).toBe(true);
  });

  it('is on elsewhere in src/ui-kit', () => {
    const counts = countMatching(files(invalid, 'src/ui-kit/other'), RULE);
    expect(Object.values(counts).every((n) => n === 1)).toBe(true);
  });
});
