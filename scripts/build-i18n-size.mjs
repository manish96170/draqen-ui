// Builds the i18n modules on their own (dist-i18n/) so `npm run size` can measure them honestly even
// while no shell chunk imports them yet. React is external: it is counted in the core chunk, not here.
import { build, transformWithEsbuild } from 'vite';
import { fileURLToPath, URL } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));

// Same whitespace stripping as the library build in vite.config.js (Vite keeps whitespace in ES output).
const stripWhitespace = () => ({
  name: 'dq-strip-whitespace',
  async renderChunk(/** @type {string} */ code, /** @type {{ fileName: string }} */ chunk) {
    const out = await transformWithEsbuild(code, chunk.fileName, { minifyWhitespace: true });
    return { code: out.code, map: null };
  },
});

await build({
  root,
  configFile: false,
  publicDir: false,
  logLevel: 'warn',
  define: { 'process.env.NODE_ENV': JSON.stringify('production') },
  build: {
    target: 'es2022',
    outDir: 'dist-i18n',
    emptyOutDir: true,
    lib: {
      entry: {
        'i18n-runtime': 'src/platform/i18n/index.js',
        'i18n-react': 'src/platform/i18n/react.js',
        'i18n-loader': 'src/platform/i18n/loader.js',
      },
      formats: ['es'],
    },
    rollupOptions: {
      external: ['react'],
      output: { plugins: [stripWhitespace()], chunkFileNames: 'chunks/[name]-[hash].js' },
    },
  },
});
