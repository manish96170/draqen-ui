// The Preferences sections (`ui/preferences.md`), in tab order. `built` sections render; the rest show a placeholder
// until their slice lands. Ids are the `/preferences/:section` URL segments.
export const SECTIONS = Object.freeze([
  { id: 'appearance', built: true },
  { id: 'notifications', built: false },
  { id: 'shortcuts', built: true },
  { id: 'behaviour', built: false },
  { id: 'account', built: false },
  { id: 'translation', built: false },
  { id: 'accessibility', built: false },
  { id: 'layout', built: false },
]);

export const DEFAULT_SECTION = 'appearance';
export const sectionIds = SECTIONS.map((s) => s.id);

/** Customers and guests share the reduced layout; language is part of Appearance and regional. */
export const CUSTOMER_SECTION_IDS = Object.freeze([
  'appearance',
  'notifications',
  'translation',
  'accessibility',
]);

/** @param {string | null | undefined} memberType */
export const sectionsFor = (memberType) =>
  memberType === 'customer' || memberType === 'guest'
    ? SECTIONS.filter((section) => CUSTOMER_SECTION_IDS.includes(section.id))
    : SECTIONS;
