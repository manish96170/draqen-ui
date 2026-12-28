import { defineConfig, transformWithEsbuild } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';
import { dqCss } from './tools/vite-plugin-dq-css.mjs';
import { mockApi, mockPort } from './tools/mock-server/vite-plugin.mjs';

// Vite never strips whitespace from ES library output (and its own transpile step runs before any
// input-plugin renderChunk); an OUTPUT plugin runs last, so shipped chunks and the size budget are honest.
/** @returns {import('rollup').OutputPlugin} */
const stripWhitespace = () => ({
  name: 'dq-strip-whitespace',
  async renderChunk(code, chunk) {
    const out = await transformWithEsbuild(code, chunk.fileName, {
      minifyWhitespace: true,
      minifyIdentifiers: chunk.name === 'boot',
      minifySyntax: chunk.name === 'boot',
      sourcemap: true,
    });
    return { code: out.code, map: out.map };
  },
});

// The sync engine (F26 9.15 `engine` chunk) has no importer yet: until F26-U11 imports it, emit it as an extra
// entry, so the lazy chunk is built, hashed and measured by `size-limit` like the rest.
/** @returns {import('vite').Plugin} */
const emitEngine = () => ({
  name: 'dq-emit-engine',
  buildStart() {
    this.emitFile({ type: 'chunk', id: 'src/platform/sync/engine/index.js', name: 'engine' });
  },
});

// The reorder kit (F26-U45) is consumed by later features only: emit it as a lazy entry until a feature imports it.
/** @returns {import('vite').Plugin} */
const emitDnd = () => ({
  name: 'dq-emit-dnd',
  buildStart() {
    this.emitFile({ type: 'chunk', id: 'src/platform/dnd/index.js', name: 'reorder-kit' });
  },
});

// platform/sanitize (F26-U42) is lazy by design (boot has no headroom): emit it as an entry until a render site imports it.
/** @returns {import('vite').Plugin} */
const emitSanitize = () => ({
  name: 'dq-emit-sanitize',
  buildStart() {
    this.emitFile({ type: 'chunk', id: 'src/platform/sanitize/index.js', name: 'sanitize' });
  },
});

// The tour (TOUR-core) is lazy by design (boot has no headroom): emit it as an entry until the first-run gate imports it.
/** @returns {import('vite').Plugin} */
const emitTour = () => ({
  name: 'dq-emit-tour',
  buildStart() {
    this.emitFile({ type: 'chunk', id: 'src/platform/tour/index.js', name: 'tour-kit' });
  },
});

const src = fileURLToPath(new URL('./src', import.meta.url));

// A retry must not reuse a failed dependency URL from the original history module graph.
/** @returns {import('vite').Plugin} */
const retryHistory = () => ({
  name: 'dq-history-retry',
  enforce: 'pre',
  async resolveId(source, importer) {
    if (source === './history-replay.js' && importer?.endsWith('/history-store.js?retry'))
      return this.resolve('./history-replay.js?retry', importer, { skipSelf: true });
  },
});

// Modes: default = library build (dist/draqen-ui.js, ES modules, chunk plan in F26 9.15);
// `standalone` = index.html host page; `dev` = dev server with the host harness (dev/host-demo.html).
export default defineConfig(({ mode, command }) => {
  const standalone = mode === 'standalone';
  return {
    plugins: [
      dqCss(),
      retryHistory(),
      react(),
      mockApi(),
      ...(standalone ? [] : [emitEngine(), emitDnd(), emitSanitize(), emitTour()]),
    ],
    resolve: { alias: { '@': src } },
    server: {
      port: 5173,
      open: mode === 'dev' ? '/dev/host-demo.html' : false,
      // Dev and e2e only (the dev server never ships): the mock API of tools/mock-server.
      proxy: Object.fromEntries(
        ['/v1', '/__mock'].map((p) => [p, `http://127.0.0.1:${mockPort()}`]),
      ),
    },
    // Library mode does not replace NODE_ENV: without this the React development build is bundled.
    define:
      command !== 'build' || standalone
        ? {}
        : { 'process.env.NODE_ENV': JSON.stringify('production') },
    worker: { format: 'es' },
    build: {
      target: 'es2022',
      sourcemap: true,
      cssCodeSplit: false,
      outDir: standalone ? 'dist/standalone' : 'dist',
      emptyOutDir: true,
      ...(standalone
        ? { rollupOptions: { input: 'index.html' } }
        : {
            lib: { entry: 'src/main.js', formats: ['es'], fileName: () => 'draqen-ui.js' },
            rollupOptions: {
              output: {
                plugins: [stripWhitespace()],
                entryFileNames: (chunk) =>
                  ['engine', 'reorder-kit', 'sanitize', 'tour-kit'].includes(chunk.name)
                    ? `chunks/${chunk.name}-[hash].js`
                    : 'draqen-ui.js',
                // Lazy chunks that carry React Aria code (the shared dialog/list parts and the widgets on top
                // of them) get an `rac-` prefix, so the size budget can name them without guessing.
                chunkFileNames: (chunk) =>
                  chunk.moduleIds.some((id) => id.includes('/node_modules/react-aria-components/'))
                    ? 'chunks/rac-[name]-[hash].js'
                    : 'chunks/[name]-[hash].js',
                manualChunks(id) {
                  if (
                    /node_modules\/(react|react-dom|scheduler|@reduxjs|immer|reselect|redux|react-redux)\//.test(
                      id,
                    )
                  )
                    return 'core';
                  if (id.includes('/src/platform/sync/engine/')) return 'engine';
                  // The DOMPurify fallback is its own lazy chunk; the allow-list and enforcement stay in `sanitize`.
                  if (
                    id.includes('/node_modules/dompurify/') ||
                    id.endsWith('/sanitize/dompurify-lazy.js')
                  )
                    return 'dompurify';
                  if (id.includes('/src/platform/sanitize/') && !id.includes('__tests__'))
                    return 'sanitize';
                },
              },
            },
          }),
    },
    test: { projects: ['vitest.config.js'] },
  };
});
