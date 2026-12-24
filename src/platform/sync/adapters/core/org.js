// Core adapters, people and structure (F26 8.3, tier `full`): who works where.
import { metadata, words } from './shape.js';

export const Team = metadata('Team', 'teams', {
  keep: ['id', 'key', 'name', 'icon', 'color', 'parent_id', 'private', 'archived_at'],
  indexes: { key: 'key', parent_id: 'parent_id' },
  search: (row) => words(row.key, row.name),
});

export const Member = metadata('Member', 'members', {
  keep: ['id', 'name', 'email', 'avatar_id', 'type', 'active'],
  indexes: { type: 'type' },
  search: (row) => words(row.name, row.email),
  fields: { email: (row) => row.email, name: (row) => row.name },
});

export const Group = metadata('Group', 'groups', {
  keep: ['id', 'name', 'member_count'],
  search: (row) => words(row.name),
});

export const Component = metadata('Component', 'components', {
  keep: ['id', 'team_id', 'name', 'lead_id'],
  indexes: { team_id: 'team_id' },
  search: (row) => words(row.name),
});

export const Project = metadata('Project', 'projects', {
  keep: [
    'id',
    'name',
    'key',
    'status',
    'lead_id',
    'color',
    'icon',
    'team_ids',
    'start_date',
    'target_date',
  ],
  indexes: { status: 'status', lead_id: 'lead_id', team_ids: { key: 'team_ids', multi: true } },
  search: (row) => words(row.key, row.name),
});

export const Milestone = metadata('Milestone', 'milestones', {
  keep: ['id', 'project_id', 'name', 'target_date', 'position'],
  indexes: { project_id: 'project_id', target_date: { key: 'target_date', ordered: true } },
  search: (row) => words(row.name),
});
