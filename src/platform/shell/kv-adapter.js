// Adapts the `kv` object store of the main database to the small interface the shell needs. Every failure is
// swallowed by the callers: the shell keeps working from memory when IndexedDB is unavailable.

/** @param {{ get(store: string, key: any): Promise<any>, put(store: string, value: any, key?: any): Promise<any> }} db
 * @returns {import('./history-store.js').Kv} */
export const createDatabaseKv = (db) => ({
  get: (key) => db.get('kv', key),
  set: (key, value) => db.put('kv', value, key),
});
