// Adapter registry (F26 8.3, U12). Entities without an adapter are server-first: loaded through RTK Query, never
// stored in the engine. The registry accepts adapters later without structural change, but is closed at boot.
// Wiring is deliberately not here (U12 scope = registry + adapters): feature manifests carry `entities` (defineFeature)
// and the engine host (U13/U16) registers them, then calls `close()` once at `sync.start()`; until then nothing runs.
import { coreAdapters } from './adapters/core/index.js';

/** @typedef {import('./adapter.js').Entity} Entity */
/** @typedef {{ mode: 'engine', adapter: Entity } | { mode: 'server-first', adapter: null }} Resolution */

export class Registry {
  /** @type {Map<string, Entity>} */
  #byType = new Map();
  #closed = false;

  /** @param {Entity} adapter */
  register(adapter) {
    if (this.#closed) throw new Error(`registry is closed, cannot register "${adapter?.type}"`);
    if (this.#byType.has(adapter.type))
      throw new Error(`entity "${adapter.type}" is already registered`);
    for (const other of this.#byType.values())
      if (other.store === adapter.store || other.slice === adapter.slice)
        throw new Error(`entity "${adapter.type}" reuses the store or slice of "${other.type}"`);
    this.#byType.set(adapter.type, adapter);
    return this;
  }

  /** Called once at `sync.start()`; afterwards `register` throws. */
  close() {
    this.#closed = true;
    return this;
  }

  get closed() {
    return this.#closed;
  }

  /** @param {string} type */
  has(type) {
    return this.#byType.has(type);
  }

  /** @param {string} type @returns {Entity | undefined} */
  get(type) {
    return this.#byType.get(type);
  }

  /** @returns {Entity[]} in registration order */
  list() {
    return [...this.#byType.values()];
  }

  /** Unknown types and `ondemand` adapters are server-first. @param {string} type @returns {Resolution} */
  resolve(type) {
    const adapter = this.#byType.get(type);
    return adapter && adapter.tier !== 'ondemand'
      ? { mode: 'engine', adapter }
      : { mode: 'server-first', adapter: null };
  }

  /** @param {string} type */
  isServerFirst(type) {
    return this.resolve(type).mode === 'server-first';
  }
}

/** @param {readonly Entity[]} [adapters] */
export function createRegistry(adapters = []) {
  const registry = new Registry();
  for (const a of adapters) registry.register(a);
  return registry;
}

/** The first-release registry: metadata set and `Notification`. `Issue` joins with U15. */
export const createCoreRegistry = () => createRegistry(coreAdapters);
