// Dev and test only mock API (F26 9.18): plain node:http, no dependencies, never part of a production
// bundle. `npm run mock` runs it alone; the Vite dev server also starts it (see vite.config.js) and proxies
// `/v1` and `/__mock` to it. Test runs pick a state with the `x-mock-scope` header.
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { handleApi, handleControl, problem } from './routes.mjs';
import { stateFor } from './state.mjs';

export const DEFAULT_PORT = 4010;

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
  'access-control-allow-headers': '*',
  'access-control-expose-headers': 'x-request-id',
};

/** @param {http.IncomingMessage} req */
async function readBody(req) {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const text = Buffer.concat(chunks).toString('utf8');
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/** @param {http.ServerResponse} res @param {import('./routes.mjs').MockResponse} out @param {string | undefined} requestId */
function send(res, out, requestId) {
  const payload = out.status === 204 ? '' : JSON.stringify(out.body);
  res.writeHead(out.status, {
    ...CORS,
    'content-type': 'application/json',
    ...out.headers,
    ...(requestId && { 'x-request-id': requestId }),
  });
  res.end(payload);
}

/** @param {Map<string, import('./state.mjs').MockState>} scopes */
function createHandler(scopes) {
  return async (
    /** @type {http.IncomingMessage} */ req,
    /** @type {http.ServerResponse} */ res,
  ) => {
    const url = new URL(req.url ?? '/', 'http://mock');
    const requestId = /** @type {string | undefined} */ (req.headers['x-request-id']);
    if (req.method === 'OPTIONS') return send(res, { status: 204, body: null }, requestId);
    const scope = String(req.headers['x-mock-scope'] ?? url.searchParams.get('scope') ?? 'default');
    const state = stateFor(scopes, scope);
    const mock = {
      method: req.method ?? 'GET',
      path: url.pathname,
      query: url.searchParams,
      headers: /** @type {Record<string, string | undefined>} */ (req.headers),
      body: await readBody(req),
    };
    if (url.pathname.startsWith('/__mock/'))
      return send(res, handleControl(state, mock), requestId);
    if (!url.pathname.startsWith('/v1/'))
      return send(res, problem(404, 'not_found', 'the mock serves /v1 only'), requestId);
    if (state.knobs.latencyMs) await new Promise((r) => setTimeout(r, state.knobs.latencyMs));
    return send(res, handleApi(state, mock), requestId);
  };
}

/**
 * @param {{ port?: number, host?: string }} [options] port 0 picks a free one
 * @returns {Promise<{ port: number, url: string, close: () => Promise<void> }>}
 */
export function createMockServer({ port = DEFAULT_PORT, host = '127.0.0.1' } = {}) {
  const server = http.createServer(createHandler(new Map()));
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, () => {
      const bound = /** @type {import('node:net').AddressInfo} */ (server.address()).port;
      resolve({
        port: bound,
        url: `http://${host}:${bound}`,
        close: () =>
          new Promise((done) => {
            server.closeAllConnections();
            server.close(() => done());
          }),
      });
    });
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.MOCK_PORT ?? DEFAULT_PORT);
  createMockServer({ port }).then(
    (m) => console.log(`draqen mock API on ${m.url}/v1`),
    (e) => {
      console.error(e.message);
      process.exit(1);
    },
  );
}
