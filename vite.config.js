import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

const src = fileURLToPath(new URL('./src', import.meta.url));

// Modes: default = library build (dist/draqen-ui.js, ES modules, chunk plan in F26 9.15);
// `standalone` = index.html host page; `dev` = dev server with the host harness (dev/host-demo.html).
export default defineConfig(({ mode }) => {
  const standalone = mode === 'standalone';
  return {
    plugins: [react()],
    resolve: { alias: { '@': src } },
    server: { port: 5173, open: mode === 'dev' ? '/dev/host-demo.html' : false },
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
                chunkFileNames: 'chunks/[name]-[hash].js',
                manualChunks(id) {
                  if (
                    /node_modules\/(react|react-dom|scheduler|@reduxjs|immer|reselect|redux|react-redux)\//.test(
                      id,
                    )
                  )
                    return 'core';
                  if (id.includes('/src/platform/sync/engine/')) return 'engine';
                },
              },
            },
          }),
    },
    test: { projects: ['vitest.config.js'] },
  };
});
