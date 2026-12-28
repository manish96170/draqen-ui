// Entry of the lazy tour chunk: first-run gate, definition lookup, error isolation, progress persistence.
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { TourBoundary, TourLayer } from './TourLayer.jsx';
import { createTourSettings, shouldStartTour } from './tour-settings.js';

/** In-memory default until the prefs and settings platform can persist the tour keys (see tour-settings.js). */
const fallbackSettings = createTourSettings();

/** @param {import('./tour-settings.js').TourSettings} [settings] @returns {{ settings: import('./tour-settings.js').TourSettings, state: import('./tour-settings.js').TourSettingsState }} */
export function useTourSettings(settings = fallbackSettings) {
  const state = useSyncExternalStore(settings.subscribe, settings.getState, settings.getState);
  return { settings, state };
}

/**
 * @param {{ registry: ReturnType<typeof import('./tour-registry.js').createTourRegistry>, tourId: string,
 *   root: ParentNode, settings?: import('./tour-settings.js').TourSettings, explicit?: boolean, ctx?: unknown,
 *   navigate?: (route: string) => void, onEnd?: (how: 'completed' | 'dismissed') => void }} props
 */
export function TourRunner({
  registry,
  tourId,
  root,
  settings,
  explicit = false,
  ctx,
  navigate,
  onEnd,
}) {
  const { settings: s, state } = useTourSettings(settings);
  const [tour, setTour] = useState(
    /** @type {import('./tour-registry.js').TourDef | null} */ (null),
  );
  const [over, setOver] = useState(false);
  const ended = useRef(false);
  const allowed = shouldStartTour(state, tourId, { explicit });
  useEffect(() => {
    if (!allowed) return undefined;
    let live = true;
    registry.get(tourId).then((def) => {
      if (live && def && (def.when?.(ctx) ?? true)) setTour(def);
    });
    return () => {
      live = false;
    };
  }, [allowed, registry, tourId, ctx]);
  if (!tour || over) return null;
  /** @param {'completed' | 'dismissed'} how */
  const finish = (how) => {
    if (ended.current) return;
    ended.current = true;
    setOver(true);
    s.mark(tourId, how);
    onEnd?.(how);
  };
  return (
    <TourBoundary onError={() => finish('dismissed')}>
      <TourLayer
        tour={tour}
        root={root}
        ctx={ctx}
        focusCard={explicit}
        navigate={navigate}
        onFinish={finish}
      />
    </TourBoundary>
  );
}
