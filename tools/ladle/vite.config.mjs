// Vite config for Ladle (`npm run stories`, `npm run stories:build`). The root vite.config.js is a library build
// (lib entry, emitted lazy chunks, a stripped output): Ladle's own entry cannot resolve under it, so stories get
// this plain app config with only the plugins and the `@` alias the kit needs.
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import { dqCss } from '../vite-plugin-dq-css.mjs';

export default defineConfig({
  plugins: [dqCss(), react()],
  resolve: { alias: { '@': fileURLToPath(new URL('../../src', import.meta.url)) } },
});
