`<draqen-app>` custom element. Owner feature: F26.

- `DraqenApp.js`: the element. No React import: it creates the root structure (`.dq-root` > `.dq-app-mount` + `.dq-layer-root`), then loads `src/app/boot.jsx` on first connect.
- `mount-mode.js`: shadow vs light policy and the one-mount-mode-per-page claim.
- Attributes: `mode` (`embedded|fullscreen|standalone`), `embedded`, `mount` (`shadow|light`, read at first connect), `debug` (renders the React Aria probe dialog), `theme` (`system|light|dark|high-contrast`, live), `density` (`compact|comfortable`, live), `nonce` (CSP nonce for injected `<style>` elements, read at first connect).
- `telemetry` (host opt-in, read at first connect): empty = default 10 % session sample, a number = that percent, `0` = off. Batches go to `POST /v1/telemetry/ui` (identifiers, counts and durations only, F26 RULE-48). `debug` also shows the perf HUD and exposes `window.__draqenPerf`; with `debug` alone telemetry only prints to the console.
- Unmount is exception-safe: a throwing unmount still removes the root, releases the page mode and disposes styles; the error is reported as `draqen:error` with `code: 'unmount_failed'`, `fatal: false`.
- Disconnect unmounts on a microtask, so moving the element inside the document does not remount it.

See the root README, section `<draqen-app>`.
