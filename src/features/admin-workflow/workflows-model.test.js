import { describe, expect, it } from 'vitest';
import {
  canPatch,
  docOf,
  errorText,
  isHiddenFor,
  isUuid,
  sortStatuses,
  statusOps,
  textOf,
  transitionOp,
  withHidden,
} from './workflows-model.js';

const st = (
  /** @type {string} */ id,
  /** @type {string} */ category,
  /** @type {string} */ sort_key,
) => ({
  id,
  category,
  sort_key,
  name_default: id,
  name_i18n: { en: id },
});

describe('workflows-model', () => {
  it('orders statuses by category, then sort key, without mutating', () => {
    const input = /** @type {any[]} */ ([
      st('d', 'completed', '1'),
      st('b', 'started', '2'),
      st('a', 'started', '1'),
    ]);
    expect(sortStatuses(input).map((s) => s.id)).toEqual(['a', 'b', 'd']);
    expect(input[0].id).toBe('d');
  });

  it('prefers the draft document and falls back to live', () => {
    expect(docOf(/** @type {any} */ ({ draft: { document: { x: 1 } }, live: { y: 1 } }))).toEqual({
      x: 1,
    });
    expect(docOf(/** @type {any} */ ({ live: { y: 1 } }))).toEqual({ y: 1 });
    expect(docOf(/** @type {any} */ ({})).statuses).toEqual([]);
  });

  it('builds status ops: a rename keeps other locales and SLA pause is only sent when it changed', () => {
    const s = /** @type {any} */ ({
      id: 's',
      name_i18n: { en: 'A', de: 'B' },
      sla_pause: { enabled: false },
    });
    const same = statusOps(s, { name: ' C ', customerLabel: '', pause: false }, 'en');
    expect(same).toEqual([
      {
        op: 'status.update',
        args: { id: 's', name_i18n: { en: 'C', de: 'B' }, customer_label: null },
      },
    ]);
    const paused = statusOps(s, { name: 'A', customerLabel: 'x', pause: true }, 'en');
    expect(paused.map((o) => o.op)).toEqual(['status.update', 'status.set_sla_pause']);
  });

  it('builds a transition op, and needs every atom of patchWorkflowDraft', () => {
    expect(
      transitionOp(/** @type {any} */ ({ id: 't', from_status_id: null, to_status_id: 'x' }), false)
        .args,
    ).toMatchObject({ id: 't', is_enabled: false });
    expect(canPatch(['workflow.edit'])).toBe(false);
    expect(
      canPatch(['workflow.edit', 'workflow.transitions.edit', 'gate.manage', 'sla.policy.manage']),
    ).toBe(true);
  });

  it('adds and removes a hidden audience and keeps the others', () => {
    const base = [{ subject_type: 'member_type', member_type: 'guest' }];
    const on = withHidden(base, 'customer', true);
    expect(isHiddenFor(on, 'customer')).toBe(true);
    expect(isHiddenFor(withHidden(on, 'customer', false), 'customer')).toBe(false);
    expect(isHiddenFor(withHidden(on, 'customer', false), 'guest')).toBe(true);
    expect(isHiddenFor([{ subject_type: 'everyone' }], 'customer')).toBe(true);
  });

  it('validates ids, picks text by locale and maps errors', () => {
    expect(isUuid('00000000-0000-4000-8000-000000000a01')).toBe(true);
    expect(isUuid('nope')).toBe(false);
    expect(textOf({ en: 'E', de: 'D' }, 'de-AT')).toBe('D');
    expect(textOf({ en: 'E' }, 'fr')).toBe('E');
    const t = (/** @type {string} */ k) => k;
    expect(errorText(t, { code: 'version_conflict' })).toContain('conflict');
    expect(errorText(t, { status: 403 })).toContain('forbidden');
    expect(errorText(t, { status: 500 })).toContain('generic');
  });
});
