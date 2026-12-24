// Mounts the F26-U45 reorder kit in a shadow root (default) or the light DOM (?mount=light).
import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createI18n } from '@/platform/i18n/runtime.js';
import { createGlobLoader } from '@/platform/i18n/loader.js';
import { I18nProvider } from '@/platform/i18n/react.js';
import { ReorderLiveRegion, moveItem, useReorderKeyboard } from '@/platform/dnd/index.js';

/** @type {Record<string, string>} */
const NAMES = { a: 'Alpha', b: 'Beta', c: 'Gamma', d: 'Delta' };

function Demo() {
  const [ids, setIds] = useState(['a', 'b', 'c', 'd']);
  const kit = useReorderKeyboard({
    ids,
    nameOf: (id) => NAMES[id],
    onMove: (_id, to, from) => setIds((cur) => [...moveItem(cur, from, to)]),
  });
  return (
    <section aria-label="Reorder demo">
      <ul aria-label="Tasks" style={{ listStyle: 'none', padding: 0 }}>
        {ids.map((id) => (
          <li key={id} style={{ display: 'flex', gap: 8, padding: 4 }}>
            {/* biome-ignore lint/a11y/useSemanticElements: the kit under test drives a non-button drag handle */}
            <span
              role="button"
              tabIndex={0}
              aria-label={NAMES[id]}
              data-testid={`item-${id}`}
              style={kit.liftedId === id ? { outline: '2px solid blue' } : undefined}
              {...kit.itemProps(id)}
            >
              {NAMES[id]}
            </span>
            <button type="button" data-testid={`up-${id}`} {...kit.handleProps(id, 'up')}>
              Up
            </button>
            <button type="button" data-testid={`down-${id}`} {...kit.handleProps(id, 'down')}>
              Down
            </button>
          </li>
        ))}
      </ul>
      <ReorderLiveRegion message={kit.message} />
    </section>
  );
}

const light = new URLSearchParams(location.search).get('mount') === 'light';
const slot = /** @type {HTMLElement} */ (document.getElementById('slot'));
const mountPoint = document.createElement('div');
if (light) slot.append(mountPoint);
else slot.attachShadow({ mode: 'open' }).append(mountPoint);
const i18n = createI18n({ locale: 'en', loaders: createGlobLoader(), dev: false });
createRoot(mountPoint).render(
  <StrictMode>
    <I18nProvider i18n={i18n}>
      <Demo />
    </I18nProvider>
  </StrictMode>,
);
