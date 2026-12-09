`<draqen-app>` custom element. Owner feature: F26.

- `DraqenApp.js`: the element. No React import: it creates the root structure (`.dq-root` > `.dq-app-mount` + `.dq-layer-root`), then loads `src/app/boot.jsx` on first connect.
- `mount-mode.js`: shadow vs light policy and the one-mount-mode-per-page claim.
- Attributes: `mode` (`embedded|fullscreen|standalone`), `embedded`, `mount` (`shadow|light`, read at first connect), `debug` (renders the React Aria probe dialog), `theme` (`system|light|dark|high-contrast`, live), `density` (`compact|comfortable`, live), `nonce` (CSP nonce for injected `<style>` elements, read at first connect).
- Unmount is exception-safe: a throwing unmount still removes the root, releases the page mode and disposes styles; the error is reported as `draqen:error` with `code: 'unmount_failed'`, `fatal: false`.
- Disconnect unmounts on a microtask, so moving the element inside the document does not remount it.

See the root README, section `<draqen-app>`.
