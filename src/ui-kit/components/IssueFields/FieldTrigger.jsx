import { Button } from '../Button/index.jsx';

/** Ghost trigger shared by the issue pickers; `bare` drops the text (compact, for rows) and keeps the name in aria-label.
 * @param {{ name: string, bare?: boolean, icon?: string, children: import('react').ReactNode, text?: import('react').ReactNode }} p */
export function FieldTrigger({ name, bare, icon, children, text }) {
  return (
    <Button variant="ghost" size={bare ? 'sm' : 'md'} icon={icon} aria-label={name}>
      {children}
      {!bare && text}
    </Button>
  );
}
