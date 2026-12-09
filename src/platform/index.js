// PUBLIC API barrel of the platform (F26 2.2). Features import only from '@/platform'.
// Owner feature: F26. Keep this barrel Node-loadable until the generator resolves features another way.
export { defineFeature } from './features/defineFeature.js';
export { createRegistry, injectReducer } from './features/registry.js';
export * from './theme/index.js';
