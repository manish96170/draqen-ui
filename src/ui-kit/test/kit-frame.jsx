// Story wrapper: the i18n runtime, the token sheet and the kit stylesheets (what <draqen-app> provides).
import { useEffect, useMemo, useState } from 'react';
import { UNSAFE_PortalProvider as PortalProvider } from 'react-aria/PortalProvider';
import { I18nProvider } from '@/platform/i18n/react.js';
import { StylesContext } from '@/platform/shell/styles-context.js';
import { installStyles } from '@/platform/shell/styles.js';
import tokensCss from '@/platform/theme/tokens.css?dq';
import { createKitI18n } from './kit-i18n.js';

/** @param {{ theme?: 'light' | 'dark' | 'high-contrast', dir?: 'ltr' | 'rtl', children?: import('react').ReactNode }} props */
export function KitFrame({ theme = 'light', dir = 'ltr', children }) {
  const [i18n, setI18n] = useState(
    /** @type {import('@/platform/i18n/runtime.js').I18n | null} */ (null),
  );
  const install = useMemo(
    () => (/** @type {string} */ id, /** @type {any} */ variants) =>
      installStyles({ target: document.head, id, variants, mount: 'light' }),
    [],
  );
  useEffect(() => {
    createKitI18n().then(setI18n);
    return install('tokens', tokensCss);
  }, [install]);
  const [layer, setLayer] = useState(/** @type {HTMLElement | null} */ (null));
  if (!i18n) return null;
  return (
    <StylesContext.Provider value={install}>
      <I18nProvider i18n={i18n}>
        <div
          className="dq-root"
          data-theme={theme}
          dir={dir}
          style={{ padding: 16, background: 'var(--dq-bg-app)', color: 'var(--dq-text-primary)' }}
        >
          <PortalProvider getContainer={layer ? () => layer : null}>
            {layer && children}
          </PortalProvider>
          <div ref={setLayer} data-dq-layer-root />
        </div>
      </I18nProvider>
    </StylesContext.Provider>
  );
}
