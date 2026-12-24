// Shared helpers of the core adapters.
import { defineEntity } from '../../adapter.js';

/** Copies the listed fields that are present (null is kept, undefined is dropped). @param {any} raw @param {string[]} keys */
export function pick(raw, keys) {
  const row = /** @type {Record<string, any>} */ ({});
  for (const k of keys) if (raw?.[k] !== undefined) row[k] = raw[k];
  return /** @type {import('../../adapter.js').Row} */ (row);
}

/** @param {string} type @param {string} slice @param {Omit<import('../../adapter.js').EntityDef, 'type' | 'slice' | 'store' | 'tier' | 'shapeVersion' | 'idOf' | 'normalize'> & { keep: string[], shapeVersion?: number, idOf?: (raw: any) => string, normalize?: (raw: any) => import('../../adapter.js').Row }} opts */
export function metadata(type, slice, { keep, idOf, shapeVersion, normalize, ...rest }) {
  return defineEntity({
    type,
    slice,
    store: `e_${type}`,
    tier: 'full',
    shapeVersion: shapeVersion ?? 1,
    idOf: idOf ?? ((raw) => raw.id),
    normalize: normalize ?? ((raw) => pick(raw, keep)),
    ...rest,
  });
}

/** Lower-cased words joined for the token index. @param {...any} parts */
export const words = (...parts) => parts.filter((p) => typeof p === 'string' && p).join(' ');
