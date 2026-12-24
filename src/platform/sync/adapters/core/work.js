// Core adapters, workflow and planning (F26 8.3, tier `full`): what an issue can be and when it is planned.
import { metadata, words } from './shape.js';

export const Status = metadata('Status', 'statuses', {
  keep: ['id', 'team_id', 'name', 'category', 'color', 'position', 'archived_at'],
  indexes: { team_id: 'team_id', category: 'category' },
  search: (row) => words(row.name),
  fields: { 'state.type': (row) => row.category },
});

// Transitions stay inline as `[[from, to], ...]`.
export const Workflow = metadata('Workflow', 'workflows', {
  keep: ['id', 'team_id', 'transitions'],
  indexes: { team_id: 'team_id' },
});

export const IssueType = metadata('IssueType', 'issueTypes', {
  keep: ['id', 'name', 'icon', 'color', 'position'],
  search: (row) => words(row.name),
});

export const Label = metadata('Label', 'labels', {
  keep: ['id', 'team_id', 'parent_id', 'name', 'color'],
  indexes: { team_id: 'team_id', parent_id: 'parent_id' },
  search: (row) => words(row.name),
});

export const Cycle = metadata('Cycle', 'cycles', {
  keep: ['id', 'team_id', 'number', 'name', 'starts_at', 'ends_at', 'completed_at'],
  indexes: { team_id: 'team_id', starts_at: { key: 'starts_at', ordered: true } },
  search: (row) => words(row.name, row.number == null ? '' : `${row.number}`),
});

export const Release = metadata('Release', 'releases', {
  keep: ['id', 'team_id', 'name', 'state', 'released_at'],
  indexes: { team_id: 'team_id', state: 'state' },
  search: (row) => words(row.name),
});

export const View = metadata('View', 'views', {
  keep: ['id', 'team_id', 'name', 'filter', 'owner_id', 'shared', 'icon'],
  indexes: { team_id: 'team_id', owner_id: 'owner_id' },
  search: (row) => words(row.name),
});

export const Favorite = metadata('Favorite', 'favorites', {
  keep: ['id', 'target_type', 'target_id', 'sort_key', 'folder_id'],
  indexes: { target_id: 'target_id', sort_key: { key: 'sort_key', ordered: true } },
});
