/** Rendered only with a message, so the alert role is absent otherwise. @param {{ text: string }} props */
export function FormError({ text }) {
  return text ? (
    <p className="dq-customers__muted" role="alert">
      {text}
    </p>
  ) : null;
}
