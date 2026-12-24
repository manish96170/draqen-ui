// Engine worker entry (F26-U11). Runs only inside a dedicated worker; there is no inline engine (N10 c).
// Later units register their handlers in `handlers` (bootstrap, delta, queries, mutations).
import { createRpc } from '../rpc.js';

export const handlers = {
  ping: () => 'pong',
};

/** Wire the RPC endpoint on a worker scope and announce readiness. @param {*} scope */
export function startWorker(scope, table = handlers) {
  const rpc = createRpc(scope);
  for (const [name, fn] of Object.entries(table)) rpc.on(name, fn);
  rpc.notify('ready');
  return rpc;
}

const scope = /** @type {*} */ (globalThis);
if (typeof scope.WorkerGlobalScope === 'function' && scope instanceof scope.WorkerGlobalScope) {
  startWorker(scope);
}
