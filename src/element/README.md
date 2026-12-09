`<draqen-app>` custom element. Owner feature: F26.

- `DraqenApp.js`: the element. No React import: it creates the root structure (`.dq-root` > `.dq-app-mount` + `.dq-layer-root`), then loads `src/app/boot.jsx` on first connect.
- `mount-mode.js`: shadow vs light policy and the one-mount-mode-per-page claim.
- Attributes: `mode` (`embedded|fullscreen|standalone`), `embedded`, `mount` (`shadow|light`, read at first connect), `debug` (renders the React Aria probe dialog), `theme` (reserved).
- Disconnect unmounts on a microtask, so moving the element inside the document does not remount it.

See the root README, section `<draqen-app>`.
