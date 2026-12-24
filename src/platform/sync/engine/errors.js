/** @typedef {'quota' | 'blocked' | 'version' | 'unavailable' | 'upgrade' | 'closed' | 'aborted' | 'constraint' | 'unknown'} IdbErrorCode */

export class IdbError extends Error {
  /** @param {IdbErrorCode} code @param {string} message @param {unknown} [cause] */
  constructor(code, message, cause) {
    super(message, { cause });
    this.name = 'IdbError';
    this.code = code;
  }
}

/** Names browsers use when storage cannot be written at all (private mode, disabled storage, no disk). */
const UNAVAILABLE = new Set([
  'SecurityError',
  'InvalidStateError',
  'UnknownError',
  'NotSupportedError',
]);
const BY_NAME = /** @type {Record<string, IdbErrorCode>} */ ({
  QuotaExceededError: 'quota',
  VersionError: 'version',
  ConstraintError: 'constraint',
  AbortError: 'aborted',
  TransactionInactiveError: 'aborted',
});

/**
 * Maps whatever IndexedDB (or a callback) threw to an IdbError; an IdbError passes through.
 * @param {unknown} err
 * @returns {IdbError}
 */
export function classify(err) {
  if (err instanceof IdbError) return err;
  const name = /** @type {{ name?: string } | null | undefined} */ (err)?.name ?? '';
  const message =
    /** @type {{ message?: string } | null | undefined} */ (err)?.message ?? String(err);
  /** @type {IdbErrorCode} */
  const code = BY_NAME[name] ?? (UNAVAILABLE.has(name) ? 'unavailable' : 'unknown');
  return new IdbError(code, message, err);
}

/** Errors after which persistence is switched to memory for the session (RULE-23, 8.2.5 item 5). */
export const isDegrading = (/** @type {IdbError} */ e) =>
  e.code === 'quota' || e.code === 'unavailable';
