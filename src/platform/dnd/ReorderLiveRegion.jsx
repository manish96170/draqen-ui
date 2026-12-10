/** @type {import('react').CSSProperties} */
const hidden = {
  position: 'absolute',
  width: 1,
  height: 1,
  margin: -1,
  padding: 0,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
  border: 0,
};

/**
 * Visually hidden polite live region. Render it once next to the reorderable list, inside the same root, so
 * it works in a shadow root. @param {{ message: string }} props
 */
export function ReorderLiveRegion({ message }) {
  return (
    <div role="status" aria-live="polite" aria-atomic="true" style={hidden} data-reorder-live="">
      {message}
    </div>
  );
}
