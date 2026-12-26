// @vitest-environment node
import { expect, it } from 'vitest';
import { serializeVariants } from './vite-plugin-dq-css.mjs';

it.each([
  {
    shadow: ':host{color:red}',
    layered: '@layer dq{.dq-root{color:red!important}}',
    plain: '.dq-root{color:red!important}',
  },
  { shadow: 'a', layered: '@layer dq{x\u0001!important}', plain: 'x\u0001!important' },
  { shadow: 'a', layered: 'not a wrapper', plain: 'different' },
])('emits byte-identical CSS variants', async (variants) => {
  const code = serializeVariants(variants);
  const result = await import(`data:text/javascript,${encodeURIComponent(code)}`);
  expect(result.default).toEqual(variants);
  expect(Object.keys(result.default)).toEqual(Object.keys(variants));
});
