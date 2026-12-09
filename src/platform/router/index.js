// Public router API (re-exported through @/platform). Core is React-free; bindings live in ./react.jsx.
export { createRouter } from './router.js';
export { createBrowserHistory, createMemoryHistory, MAX_HISTORY } from './history.js';
export { compileRoutes, matchPath, parseTo } from './match.js';
export { evaluateGuard } from './guards.js';
