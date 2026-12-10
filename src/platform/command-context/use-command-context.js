import { createContext, useContext, useEffect } from 'react';

/** The registry of the app element; provided by the shell. */
export const CommandRegistryContext = createContext(
  /** @type {import('../command/registry.js').CommandRegistry | null} */ (null),
);

/**
 * Registers a command context while the component is mounted and re-registers when `spec` changes
 * (memoise it); `null` registers nothing, so a selection that clears removes its pill.
 * @param {import('./context.js').CommandContextSpec | null} spec
 */
export function useCommandContext(spec) {
  const registry = useContext(CommandRegistryContext);
  useEffect(
    () => (spec && registry ? registry.registerContext(spec) : undefined),
    [registry, spec],
  );
}
