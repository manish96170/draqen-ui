import { useMemo } from 'react';
import {
  Header,
  Input,
  ListBox,
  ListBoxItem,
  ListBoxSection,
  SearchField,
  Text,
} from 'react-aria-components';
import { useT } from '@/platform/i18n/react.js';
import { useKeymap } from '@/platform/keymap/react.jsx';
import { useImeSafeEnter } from '@/ui-kit';

/** Section ids the platform labels itself; anything else shows its own text. */
const SECTION_LABELS = /** @type {Record<string, string>} */ ({
  navigate: 'shell.command.section.navigate',
  actions: 'shell.command.section.actions',
  preferences: 'shell.command.section.preferences',
  admin: 'shell.command.section.admin',
});

/** @param {(key: string) => string} t @param {string} id */
function sectionLabel(t, id) {
  const key = SECTION_LABELS[id];
  // i18n-key: shell.command.section.navigate, shell.command.section.actions, shell.command.section.preferences, shell.command.section.admin
  return key ? t(key) : id;
}

/** @param {import('./registry.js').Ranked[]} items @returns {{ id: string, items: import('./registry.js').Ranked[] }[]} in order of first appearance */
function group(items) {
  /** @type {Map<string, import('./registry.js').Ranked[]>} */
  const map = new Map();
  for (const c of items) {
    const id = c.section ?? 'actions';
    map.set(id, [...(map.get(id) ?? []), c]);
  }
  return [...map].map(([id, list]) => ({ id, items: list }));
}

/** @param {{ command: import('./registry.js').Ranked, onRun: () => void }} props */
function CommandItem({ command: c, onRun }) {
  const keymap = useKeymap();
  const keys = c.shortcut ? keymap.labelsOf(c.shortcut).join(' ') : '';
  return (
    <ListBoxItem id={c.id} textValue={c.title} className="dq-command-item" onAction={onRun}>
      <span className="dq-command-text">
        <Text slot="label" className="dq-command-title">
          {c.title}
        </Text>
        {c.subtitle ? (
          <Text slot="description" className="dq-command-subtitle">
            {c.subtitle}
          </Text>
        ) : null}
      </span>
      {keys ? <kbd className="dq-kbd">{keys}</kbd> : null}
    </ListBoxItem>
  );
}

/** @param {{ items: import('./registry.js').Ranked[], onRun: (c: import('./registry.js').Ranked) => void }} props */
export function CommandList({ items, onRun }) {
  const t = useT();
  const groups = useMemo(() => group(items), [items]);
  return (
    <ListBox
      aria-label={t('shell.command.results.label')}
      className="dq-command-list"
      renderEmptyState={() => (
        <div className="dq-command-empty">{t('shell.command.empty.message')}</div>
      )}
    >
      {groups.map((g) => (
        <ListBoxSection key={g.id} className="dq-command-section">
          <Header className="dq-command-header">{sectionLabel(t, g.id)}</Header>
          {g.items.map((c) => (
            <CommandItem key={c.id} command={c} onRun={() => onRun(c)} />
          ))}
        </ListBoxSection>
      ))}
    </ListBox>
  );
}

/**
 * React Aria's Autocomplete forwards Enter to the highlighted option with `document.getElementById`, which cannot
 * see into a shadow root. When it cannot find the option, run it here (when it can, React Aria already has).
 * @param {import('react').KeyboardEvent<HTMLInputElement>} e
 */
function enterInShadowRoot(e) {
  const id = e.currentTarget.getAttribute('aria-activedescendant');
  if (!id || document.getElementById(id)) return;
  const root = /** @type {Document | ShadowRoot} */ (e.currentTarget.getRootNode());
  const item = root.getElementById?.(id);
  if (item) {
    e.preventDefault();
    item.click();
  }
}

/** The field the dialog exists for: it takes focus when the menu opens. */
export function CommandSearch() {
  const t = useT();
  const ime = useImeSafeEnter(enterInShadowRoot);
  return (
    <SearchField
      // eslint-disable-next-line jsx-a11y/no-autofocus
      autoFocus
      className="dq-command-search"
      aria-label={t('shell.command.input.label')}
    >
      <Input
        className="dq-command-input"
        role="combobox"
        {...ime}
        aria-expanded="true"
        placeholder={t('shell.command.input.placeholder')}
      />
    </SearchField>
  );
}
