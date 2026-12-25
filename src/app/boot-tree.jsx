import { AuthGate } from '@/features/auth/gate/AuthGate.jsx';
import { RootBoundary } from '@/platform/errors/RootBoundary.jsx';
import { Providers } from '@/platform/shell/Providers.jsx';
import { Shell } from '@/platform/shell/Shell.jsx';
import { useSelector } from '@/platform/store/react.js';
import { selectSession } from '@/platform/store/session.js';
import { isStaff } from '@/platform/menus/model.js';
import { PrefsContext } from '@/platform/prefs-ui/prefs-context.js';
import { emit } from './boot-services.js';
import { usePrefsServices } from './use-prefs.js';

/** The shell with the layout of the signed-in member type. @param {import('react').ComponentProps<typeof Shell>} props */
function ConnectedShell(props) {
  const memberType = useSelector(selectSession)?.memberType;
  return <Shell layout={isStaff(memberType) ? 'staff' : 'customer'} {...props} />;
}

/** Starts the prefs services once the session is ready; the shell and the Preferences page read them. @param {{ prefs: { store: any, rootEl: HTMLElement, i18n: any, chrome: any } } & import('react').ComponentProps<typeof Shell>} props */
function PrefsShell({ prefs: o, ...props }) {
  const prefs = usePrefsServices(o);
  return (
    <PrefsContext.Provider value={prefs?.client ?? null}>
      <ConnectedShell layoutStore={prefs?.layoutStore ?? undefined} {...props} />
    </PrefsContext.Provider>
  );
}

// The React tree of one app element: providers, root error boundary, auth gate, shell.
/** @param {{ p: import('./boot.jsx').AppProps, ctx: import('./boot.jsx').BootContext, services: ReturnType<typeof import('./boot-input.js').createAppServices>,
 *   i18n: import('@/platform/i18n/runtime.js').I18n,
 *   installStyle: import('@/platform/shell/styles-context.js').StyleInstaller,
 *   chrome: import('./use-prefs.js').PrefsChrome }} props */
export function Tree({ p, ctx, services, i18n, installStyle, chrome }) {
  const { router, store, keymap, commands, namespaces, describe, auth } = services;
  return (
    <Providers
      layerRoot={ctx.layerEl}
      i18n={i18n}
      router={router}
      store={store}
      keymap={keymap}
      rootEl={ctx.rootEl}
      installStyle={installStyle}
    >
      <RootBoundary onError={(detail) => emit(ctx.rootEl, 'draqen:error', detail)}>
        <AuthGate service={auth}>
          <PrefsShell
            prefs={{ store, rootEl: ctx.rootEl, i18n, chrome }}
            mode={p.mode}
            mount={ctx.mount}
            debug={p.debug}
            commands={commands}
            namespaces={namespaces}
            describe={describe}
          />
        </AuthGate>
      </RootBoundary>
    </Providers>
  );
}
