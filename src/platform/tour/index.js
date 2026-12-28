// Lazy tour chunk (docs/ui/ONBOARDING-TOUR.md). Import it only with `import('@/platform/tour')` after the
// first-run gate passes; nothing here belongs in the boot chunk.
export { TourLayer, TourBoundary } from './TourLayer.jsx';
export { TourRunner, useTourSettings } from './TourRunner.jsx';
export { createTourRegistry, validateTour, TARGET_ID_RE } from './tour-registry.js';
export { createTourMachine, resolveSteps } from './tour-machine.js';
export { createTourSettings, shouldStartTour, TOUR_KEYS } from './tour-settings.js';
export { findTarget, waitForTarget } from './tour-targets.js';
