// Starts the mock API next to the Vite dev server (`vite`/`npm run dev`, never `vite build`), so a proxied
// `/v1` works with one command. A port already in use means a mock is running (`npm run mock`): reuse it.
import { createMockServer, DEFAULT_PORT } from './server.mjs';

export const mockPort = () => Number(process.env.MOCK_PORT ?? DEFAULT_PORT);

/** @returns {import('vite').Plugin} */
export function mockApi() {
  return {
    name: 'dq-mock-api',
    apply: 'serve',
    async configureServer(vite) {
      if (process.env.MOCK_API === '0') return;
      try {
        const mock = await createMockServer({ port: mockPort() });
        vite.httpServer?.once('close', () => void mock.close());
      } catch (e) {
        if (/** @type {any} */ (e).code !== 'EADDRINUSE') throw e;
      }
    },
  };
}
