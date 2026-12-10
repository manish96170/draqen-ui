// Shared typedefs of the persistence layer. No runtime code.

/** @typedef {{ index?: string, query?: any, count?: number }} ReadOpts `query` is a key or a plain `{ lower, upper, lowerOpen, upperOpen }` range */

/**
 * Operations available inside a transaction. All of them return promises; await them one after another
 * without waiting on anything else (timers, fetch), or the transaction commits early.
 * @typedef {object} TxOps
 * @property {(store: string, key: any) => Promise<any>} get
 * @property {(store: string, opts?: ReadOpts) => Promise<any[]>} getAll
 * @property {(store: string, opts?: ReadOpts) => Promise<any[]>} getAllKeys
 * @property {(store: string) => Promise<[any, any][]>} entries key and value pairs, in key order
 * @property {(store: string, opts?: ReadOpts) => Promise<number>} count
 * @property {(store: string, value: any, key?: any) => Promise<any>} put resolves with the key
 * @property {(store: string, value: any, key?: any) => Promise<any>} add rejects with `constraint` when the key exists
 * @property {(store: string, query: any) => Promise<void>} delete `query` is a key or a range
 * @property {(store: string) => Promise<void>} clear
 */

/** @typedef {'strict' | 'relaxed' | 'default'} Durability */

/**
 * @typedef {object} Backend
 * @property {'idb' | 'memory'} kind
 * @property {<T>(stores: string | string[], mode: 'readonly' | 'readwrite', fn: (ops: TxOps) => Promise<T> | T, opts?: { durability?: Durability }) => Promise<T>} tx
 * @property {() => void} close
 */

export {};
