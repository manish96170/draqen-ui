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

/** Text for screen readers only (inline style: component CSS never positions). @param {import('react').HTMLAttributes<HTMLSpanElement>} props */
export function VisuallyHidden(props) {
  return <span {...props} style={hidden} />;
}
