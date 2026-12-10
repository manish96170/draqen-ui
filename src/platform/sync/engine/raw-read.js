// Reading an existing database as it is, at whatever version it has.
import { classify } from './errors.js';
import { txOps } from './idb-backend.js';

/**
 * Reads whole stores of an existing database at whatever version it has (used to keep protected rows across a reset).
 * Stores that do not exist are skipped. @param {IDBFactory} factory @param {string} name @param {string[]} stores
 * @returns {Promise<Record<string, [any, any][]>>}
 */
export function readStores(factory, name, stores) {
  return new Promise((resolve, reject) => {
    const req = factory.open(name);
    req.onerror = () => reject(classify(req.error));
    req.onsuccess = () => {
      const db = req.result;
      const present = stores.filter((s) => db.objectStoreNames.contains(s));
      if (!present.length) return resolve((db.close(), {}));
      const ops = txOps(db.transaction(present, 'readonly'));
      Promise.all(present.map((s) => ops.entries(s))).then(
        (lists) => resolve((db.close(), Object.fromEntries(present.map((s, i) => [s, lists[i]])))),
        (e) => (db.close(), reject(classify(e))),
      );
    };
  });
}
