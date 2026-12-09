// generated: do not edit. Source: src/features/*/feature.js. Regenerate with `npm run gen:registry`.
// Features are in id order. Features with `dev: true` are listed in devFeatureLoaders, dev builds only.


/** @type {ReadonlyArray<import("../platform/features/defineFeature.js").Feature>} */
export const features = [];

/** Example and fixture features: loaded in dev builds only, absent from production bundles. */
export const devFeatureLoaders = import.meta.env.DEV ? [() => import('./_example/feature.js')] : [];
