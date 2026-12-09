// The ONLY module that touches React Aria's shadow-DOM switch.
//
// `enableShadowDOM` is not public API. In the pinned versions it lives at the private
// `react-stately/private/flags/flags` path (the same module React Aria Components reads, so the
// flag is shared). react-aria-components, react-aria and react-stately are pinned to EXACT
// versions in package.json for this reason; rac-shadow.test.js fails when the path, the export
// or the behaviour changes, so an upgrade has to be a deliberate act.
//
// The flag is process-global and cannot be switched off again: one mount mode per page
// (see src/element/mount-mode.js).
import { enableShadowDOM, shadowDOM } from 'react-stately/private/flags/flags';

/** Turn on shadow-root aware focus, hide-outside and portal handling in React Aria. Idempotent. */
export function enableRacShadowDOM() {
  enableShadowDOM();
}

/** @returns {boolean} whether React Aria currently runs in shadow-DOM mode */
export function isRacShadowDOMEnabled() {
  return shadowDOM();
}
