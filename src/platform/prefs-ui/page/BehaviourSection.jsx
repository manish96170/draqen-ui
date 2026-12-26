import { useT } from '@/platform/i18n/react.js';
import { PrefField } from './PrefField.jsx';

export default function BehaviourSection() {
  const t = useT();
  return (
    <div className="dq-prefs__section">
      <p>{t('prefs.behaviour.pending.hint')}</p>
      <PrefField
        prefKey="default_home"
        kind="radio"
        label={t('prefs.behaviour.default_home.label')}
        options={[
          { id: 'inbox', label: t('prefs.behaviour.home.inbox') },
          { id: 'my_issues', label: t('prefs.behaviour.home.my_issues') },
        ]}
      />
      <PrefField
        prefKey="auto_assign_on_create"
        kind="switch"
        label={t('prefs.behaviour.auto_assign_create.label')}
      />
      <PrefField
        prefKey="auto_assign_on_start"
        kind="switch"
        label={t('prefs.behaviour.auto_assign_start.label')}
      />
      <PrefField
        prefKey="comment_submit_key"
        kind="radio"
        label={t('prefs.behaviour.comment_submit.label')}
        hint={t('prefs.behaviour.comment_submit.hint')}
        options={[
          { id: 'enter', label: t('prefs.behaviour.comment_submit.enter') },
          { id: 'mod_enter', label: t('prefs.behaviour.comment_submit.mod_enter') },
        ]}
      />
      <PrefField
        prefKey="emoji_conversion"
        kind="switch"
        label={t('prefs.behaviour.emoji.label')}
      />
      <PrefField
        prefKey="open_links_same_tab"
        kind="switch"
        label={t('prefs.behaviour.same_tab.label')}
      />
    </div>
  );
}
