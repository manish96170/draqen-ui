import { useT } from '@/platform/i18n/react.js';
import { Link, useRoute } from '@/platform/router/react.jsx';

/** @param {any} page @param {string} path @param {string} active */
const isCurrent = (page, path, active) =>
  page.id === 'preferences'
    ? (path === '/settings' || path.startsWith('/preferences')) && active !== 'shortcuts'
    : page.id === 'shortcuts'
      ? active === page.id
      : path === page.path;

/** @param {{ groups: { id: string, entries: any[] }[], active: string }} props */
export default function SettingsGroups({ groups, active }) {
  const t = useT();
  const { path } = useRoute();
  return groups.map((group) => (
    <section key={group.id}>
      <h2>
        {
          // i18n-key: shell.settings.group.personal, shell.settings.group.issues, shell.settings.group.projects, shell.settings.group.features, shell.settings.group.integrations, shell.settings.group.administration, shell.settings.group.teams
          t(`shell.settings.group.${group.id}`)
        }
      </h2>
      <ul>
        {group.entries.map((page) => (
          <li key={page.id}>
            {page.locked ? (
              <button type="button" aria-disabled="true">
                {t('shell.settings.locked', { name: page.label })}
              </button>
            ) : (
              <Link
                to={page.path}
                aria-current={isCurrent(page, path, active) ? 'page' : undefined}
              >
                {page.label}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </section>
  ));
}
