// Public entry of the sync engine (F26). The engine is a lazy chunk (9.15): nothing under ./engine/ may be
// imported statically from boot code, load it through this function.
export const loadSyncEngine = () => import('./engine/index.js');
