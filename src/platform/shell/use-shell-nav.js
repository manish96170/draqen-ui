// Builds the shell navigation from the generated feature registry. Dev-only features (the example
// feature) arrive after the first render, like their routes in boot-services.js.
import { useEffect, useMemo, useState } from 'react';
import { devFeatureLoaders, features } from '@/features/index.generated.js';
import { buildNav } from './nav.js';

/** @returns {import('./nav.js').ShellNav} */
export function useShellNav() {
  const [dev, setDev] = useState(
    /** @type {readonly import('@/platform/features/defineFeature.js').Feature[]} */ ([]),
  );
  useEffect(() => {
    if (!devFeatureLoaders.length) return undefined;
    let live = true;
    void Promise.all(devFeatureLoaders.map((load) => load())).then((mods) => {
      if (live) setDev(mods.map((m) => m.default));
    });
    return () => {
      live = false;
    };
  }, []);
  return useMemo(() => buildNav([...features, ...dev]), [dev]);
}
