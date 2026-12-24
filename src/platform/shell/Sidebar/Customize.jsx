// Customise mode of the sidebar (F26 9.8.1 CustomizeMode): reorder with Alt+Arrow or the move buttons, hide
// with the eye toggle; locked items show a lock and cannot move or hide. Loaded lazily, only in edit mode.
import { useReorderKeyboard, ReorderLiveRegion } from '@/platform/dnd/index.js';
import { useNamespaces, useT } from '@/platform/i18n/react.js';
import { moveInSection, movableIds, setItemHidden } from './layout-edit.js';

/** @param {{ section: import('./resolve.js').ResolvedSection, layout: import('./resolve.js').Layout, onChange: (l: import('./resolve.js').Layout) => void }} props */
function SectionEditor({ section, layout, onChange }) {
  const t = useT();
  useNamespaces(['dnd']);
  const label = (/** @type {string} */ id) => {
    const item = section.items.find((i) => i.id === id);
    // i18n-key: shell.sidebar.nav.aria
    return item?.labelKey ? t(item.labelKey) : id;
  };
  const kb = useReorderKeyboard({
    ids: movableIds(section),
    nameOf: label,
    onMove: (id, to) => onChange(moveInSection(layout, section, id, to)),
  });
  return (
    <ul className="dq-nav-list">
      {section.items.map((item) => (
        <li key={item.id} className="dq-edit-row" data-locked={item.locked ? '' : undefined}>
          <span
            className="dq-edit-name"
            data-hidden={item.hidden ? '' : undefined}
            tabIndex={item.locked ? undefined : 0}
            {...(item.locked ? {} : kb.itemProps(item.id))}
          >
            {label(item.id)}
          </span>
          {item.locked ? (
            <span className="dq-edit-lock">{t('shell.sidebar.customize.locked.label')}</span>
          ) : (
            <>
              <button type="button" className="dq-edit-btn" {...kb.handleProps(item.id, 'up')}>
                ↑
              </button>
              <button type="button" className="dq-edit-btn" {...kb.handleProps(item.id, 'down')}>
                ↓
              </button>
              <button
                type="button"
                className="dq-edit-btn"
                // i18n-key: shell.sidebar.customize.show.label, shell.sidebar.customize.hide.label
                aria-label={t(
                  item.hidden
                    ? 'shell.sidebar.customize.show.label'
                    : 'shell.sidebar.customize.hide.label',
                  { name: label(item.id) },
                )}
                onClick={() => onChange(setItemHidden(layout, section, item.id, !item.hidden))}
              >
                {item.hidden ? '○' : '●'}
              </button>
            </>
          )}
        </li>
      ))}
      <ReorderLiveRegion message={kb.message} />
    </ul>
  );
}

/** @param {{ sidebar: import('./resolve.js').ResolvedSidebar, layout: import('./resolve.js').Layout, onChange: (l: import('./resolve.js').Layout) => void, onReset: () => void }} props */
export default function Customize({ sidebar, layout, onChange, onReset }) {
  const t = useT();
  return (
    <div className="dq-sidebar-body" data-dq-customize="">
      {sidebar.sections.map((s) => (
        <SectionEditor key={s.id} section={s} layout={layout} onChange={onChange} />
      ))}
      <button type="button" className="dq-nav-link" onClick={onReset}>
        {t('shell.sidebar.customize.reset.label')}
      </button>
    </div>
  );
}
