import { AuthGate } from '@/features/auth/gate/AuthGate.jsx';
import { RootBoundary } from '@/platform/errors/RootBoundary.jsx';
import { Providers } from '@/platform/shell/Providers.jsx';
import { Shell } from '@/platform/shell/Shell.jsx';
import { emit } from './boot-services.js';

// The React tree of one app element: providers, root error boundary, auth gate, shell.
/** @param {{ p: import('./boot.jsx').AppProps, ctx: import('./boot.jsx').BootContext, services: ReturnType<typeof import('./boot-input.js').createAppServices>,
 *   i18n: import('@/platform/i18n/runtime.js').I18n,
 *   installStyle: import('@/platform/shell/styles-context.js').StyleInstaller }} props */
export function Tree({ p, ctx, services, i18n, installStyle }) {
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
          <Shell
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
