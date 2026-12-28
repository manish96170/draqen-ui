/** A native checkbox with a visible label or an `aria-label`. Kept off React Aria so the page adds nothing to the shared interaction chunks.
 * @param {{ label?: string, checked: boolean, disabled?: boolean, onChange: (on: boolean) => void } & Record<string, any>} props */
export function Toggle({ label, checked, disabled, onChange, ...rest }) {
  return (
    <label className="dq-wf__toggle">
      <input
        {...rest}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
      {label && <span>{label}</span>}
    </label>
  );
}
