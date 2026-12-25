// The Preferences sections (`ui/preferences.md`), in tab order. `built` sections render; the rest show a placeholder
// until their slice lands. Ids are the `/preferences/:section` URL segments.
export const SECTIONS = Object.freeze([
  { id: 'appearance', built: true },
  { id: 'notifications', built: false },
  { id: 'shortcuts', built: false },
  { id: 'behaviour', built: false },
  { id: 'account', built: false },
  { id: 'translation', built: false },
  { id: 'accessibility', built: false },
  { id: 'layout', built: false },
]);

export const DEFAULT_SECTION = 'appearance';
export const sectionIds = SECTIONS.map((s) => s.id);
