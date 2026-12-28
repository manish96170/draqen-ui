import { describe, expect, it } from 'vitest';
import {
  NO_FILTERS,
  createBody,
  customerOf,
  errorText,
  isFiltered,
  listArgs,
  patchBody,
  visibleRows,
} from './customers-model.js';

const c = (/** @type {string} */ name, /** @type {string} */ status) =>
  /** @type {any} */ ({
    id: name,
    name,
    status,
    version: 3,
    created_at: '',
    updated_at: '',
    slug: name,
  });
const t = (/** @type {string} */ k) => k;

describe('customers-model', () => {
  it('builds the list arguments: archived only on demand, financial only with the permission', () => {
    expect(listArgs(NO_FILTERS, ['customer.read'])).toMatchObject({
      first: 50,
      count: true,
      includeArchived: false,
      include: 'tier',
      orderBy: 'name',
    });
    expect(
      listArgs({ ...NO_FILTERS, state: 'all', q: ' ac ' }, ['customer.financial.read'], 'c1'),
    ).toMatchObject({
      includeArchived: true,
      q: 'ac',
      after: 'c1',
      include: 'tier,financial',
    });
  });

  it('filters the loaded rows by status', () => {
    const rows = [c('a', 'active'), c('b', 'archived'), c('c', 'prospect')];
    expect(visibleRows(rows, NO_FILTERS)).toHaveLength(2);
    expect(visibleRows(rows, { ...NO_FILTERS, state: 'all' })).toHaveLength(3);
    expect(visibleRows(rows, { ...NO_FILTERS, state: 'archived' })).toEqual([rows[1]]);
    expect(isFiltered(NO_FILTERS)).toBe(false);
    expect(isFiltered({ ...NO_FILTERS, q: 'x' })).toBe(true);
  });

  it('reads the customer from an envelope or a bare body', () => {
    expect(customerOf({ customer: { id: 'x' } })).toEqual({ id: 'x' });
    expect(customerOf({ id: 'y' })).toEqual({ id: 'y' });
    expect(customerOf(undefined)).toBeUndefined();
  });

  it('create and patch bodies: trimmed, expected_version, status only when changed', () => {
    const form = { name: ' Acme ', website: '', status: 'active', tier: '' };
    expect(createBody(form)).toEqual({ name: 'Acme', status: 'active' });
    expect(patchBody(c('Acme', 'active'), form)).toEqual({
      expected_version: 3,
      name: 'Acme',
      website_url: null,
      tier_id: null,
    });
    expect(patchBody(c('Acme', 'active'), { ...form, status: 'churned' })).toMatchObject({
      status: 'churned',
    });
  });

  it('maps errors to messages', () => {
    expect(errorText(t, { code: 'conflict' })).toBe('customers.error.conflict.body');
    expect(errorText(t, { code: 'validation_failed' })).toBe('customers.error.invalid.body');
    expect(errorText(t, { status: 403 })).toBe('customers.error.forbidden.body');
    expect(errorText(t, { status: 500 })).toBe('customers.error.generic.body');
  });
});
