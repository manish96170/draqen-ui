import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';
import { dqCss } from './tools/vite-plugin-dq-css.mjs';

export default defineConfig({
  plugins: [dqCss(), react()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: {
    globalSetup: ['./scripts/vitest-global-setup.js'],
    environment: 'jsdom',
    include: [
      'src/**/*.test.{js,jsx}',
      'scripts/**/*.test.js',
      'tools/**/*.test.js',
      'eslint-rules/**/*.test.js',
    ],
    coverage: {
      provider: 'v8',
      include: ['src/**'],
      exclude: ['src/features/index.generated.js', '**/*.stories.jsx'],
    },
  },
});
