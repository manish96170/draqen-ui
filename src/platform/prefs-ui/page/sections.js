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

// `member` and `admin` are current mock-provider aliases; the API contract uses `internal`.
/** @param {string | null | undefined} memberType */
export const isSettingsStaff = (memberType) =>
  ['internal', 'member', 'admin', 'staff'].includes(memberType ?? '');

/** @param {string | null | undefined} memberType */
export const sectionsFor = (memberType) =>
  isSettingsStaff(memberType)
    ? SECTIONS
    : SECTIONS.filter((section) => CUSTOMER_SECTION_IDS.includes(section.id));

/** @param {string | undefined} section @param {string | null | undefined} memberType */
export const effectiveSection = (section, memberType) =>
  section && sectionsFor(memberType).some((item) => item.id === section)
    ? section
    : DEFAULT_SECTION;
