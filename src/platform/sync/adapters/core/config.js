// Core adapters, configuration (F26 8.3, tier `full`): effective settings of the workspace and the user.
import { metadata, pick, words } from './shape.js';

export const CustomFieldDef = metadata('CustomFieldDef', 'fieldDefs', {
  keep: ['id', 'key', 'name', 'type', 'options', 'archived_at'],
  indexes: { key: 'key' },
  search: (row) => words(row.key, row.name),
});

// Effective configuration of one team: required and hidden fields.
export const FieldConfig = metadata('FieldConfig', 'fieldConfigs', {
  keep: ['id', 'team_id', 'required', 'hidden'],
  indexes: { team_id: 'team_id' },
});

export const Terminology = metadata('Terminology', 'terminology', {
  keep: ['id', 'terms'],
});

export const Branding = metadata('Branding', 'branding', {
  keep: ['id', 'app_name', 'accent', 'logo_id'],
});

// Effective subset only. The server key is the identity; the stored row also carries it as `id` because the
// entity slices are keyed by `id`.
export const Setting = metadata('Setting', 'settings', {
  keep: ['key', 'value', 'locked'],
  idOf: (raw) => raw.key,
  normalize: (raw) => ({ ...pick(raw, ['key', 'value', 'locked']), id: raw.key }),
  indexes: { key: 'key' },
});

// The signed-in user's synced preferences; one row, id `me`.
export const Prefs = metadata('Prefs', 'prefs', {
  keep: ['id', 'theme', 'density', 'locale', 'version'],
  idOf: () => 'me',
  normalize: (raw) => ({ ...pick(raw, ['theme', 'density', 'locale', 'version']), id: 'me' }),
});
