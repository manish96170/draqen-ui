// Core adapter `Notification` (F26 8.3, tier `full`): the inbox, last 200 plus every unread one. The cut is made by
// the engine at apply time; the adapter only shapes the row.
import { metadata, words } from './shape.js';

export const Notification = metadata('Notification', 'notifications', {
  keep: [
    'id',
    'type',
    'issue_id',
    'actor_id',
    'read',
    'read_at',
    'snoozed_until',
    'created_at',
    'excerpt',
    'url',
  ],
  indexes: {
    read: 'read',
    issue_id: 'issue_id',
    created_at: { key: 'created_at', ordered: true },
  },
  search: (row) => words(row.excerpt),
  fields: { unread: (row) => row.read !== true },
});
