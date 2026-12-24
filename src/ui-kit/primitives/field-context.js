// What a FormField hands to the control inside it: ids, description wiring and state.
import { createContext, useContext } from 'react';

/** @typedef {{ id: string, labelId: string, describedBy?: string, invalid?: boolean, required?: boolean }} FieldContextValue */
export const FieldContext = createContext(/** @type {FieldContextValue | null} */ (null));

/**
 * Merges the surrounding FormField (if any) into a control's own props; the control's props win.
 * @param {{ id?: string, invalid?: boolean, required?: boolean, 'aria-describedby'?: string, 'aria-labelledby'?: string }} own
 */
export function useFieldProps(own) {
  const ctx = useContext(FieldContext);
  const describedBy = [own['aria-describedby'], ctx?.describedBy].filter(Boolean).join(' ');
  return {
    id: own.id ?? ctx?.id,
    labelledBy: own['aria-labelledby'] ?? ctx?.labelId,
    describedBy: describedBy || undefined,
    invalid: own.invalid ?? ctx?.invalid ?? false,
    required: own.required ?? ctx?.required,
    inField: ctx !== null,
  };
}
