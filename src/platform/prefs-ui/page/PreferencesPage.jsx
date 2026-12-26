// The Preferences page (F26 9.10): tabs over the sections, the active one in the content area (embedded mode has no
// modal). Lazy chunk: it loads on the first visit to `/preferences`. Sections that are not built yet say so.
import { lazy, Suspense, useId } from 'react';
import { useI18n, useNamespaces, useT } from '@/platform/i18n/react.js';
import { useNavigate } from '@/platform/router/react.jsx';
import { useInstallStyles } from '@/platform/shell/styles-context.js';
import { useSelector } from '@/platform/store/react.js';
import { selectSession } from '@/platform/store/session.js';
import { Banner, EmptyState, Skeleton, TabPanel, Tabs, ToastProvider } from '@/ui-kit';
import { useOptionalPrefsClient, usePrefs, usePrefsClient } from '../prefs-context.js';
import { sectionsFor } from './sections.js';
import { useSaveFeedback } from './use-save-feedback.js';
import css from './prefs.css?dq';

const BUILT = {
  appearance: lazy(() => import('./AppearanceSection.jsx')),
  accessibility: lazy(() => import('./AccessibilitySection.jsx')),
  behaviour: lazy(() => import('./BehaviourSection.jsx')),
  translation: lazy(() => import('./TranslationSection.jsx')),
  layout: lazy(() => import('./LayoutSection.jsx')),
  shortcuts: lazy(() => import('./ShortcutsSection.jsx')),
};

/** @param {{ id: string }} props */
function SectionBody({ id }) {
  const t = useT();
  const Built = BUILT[/** @type {keyof typeof BUILT} */ (id)];
  if (!Built)
    return (
      <EmptyState compact title={t('prefs.planned.title')} description={t('prefs.planned.body')} />
    );
  return (
    <Suspense fallback={<Skeleton lines={4} />}>
      <Built />
    </Suspense>
  );
}

/** Without the real API the preferences last for this session only: say so on the page. */
function MockNotice() {
  const t = useT();
  if (usePrefsClient().durable) return null;
  return <Banner tone="info">{t('prefs.mock.notice.body')}</Banner>;
}

/** @param {{ active: string }} props */
function Content({ active }) {
  const t = useT();
  const navigate = useNavigate();
  const idBase = useId();
  const sections = sectionsFor(useSelector(selectSession)?.memberType);
  const saved = useSaveFeedback();
  // i18n-key: prefs.section.appearance.label, prefs.section.notifications.label, prefs.section.shortcuts.label, prefs.section.behaviour.label, prefs.section.account.label, prefs.section.translation.label, prefs.section.accessibility.label, prefs.section.layout.label
  const items = sections.map((s) => ({ id: s.id, label: t(`prefs.section.${s.id}.label`) }));
  return (
    <div className="dq-prefs">
      <h1 className="dq-prefs__title">{t('prefs.page.title')}</h1>
      <Tabs
        items={items}
        value={active}
        idBase={idBase}
        label={t('prefs.sections.aria')}
        onChange={(id) => void navigate(`/preferences/${id}`)}
      />
      <TabPanel id={active} value={active} idBase={idBase}>
        <SectionBody id={active} />
      </TabPanel>
      <MockNotice />
      <p className="dq-prefs__saved" role="status">
        {saved}
      </p>
    </div>
  );
}

/** The page once the client exists and has loaded. */
/** @param {{ active: string }} props */
function Loaded({ active }) {
  const t = useT();
  const { status } = usePrefs();
  if (status === 'error')
    return (
      <EmptyState
        tone="error"
        title={t('prefs.load.failed.title')}
        description={t('prefs.load.failed.body')}
      />
    );
  if (status !== 'ready') return <Skeleton lines={6} />;
  return (
    <ToastProvider>
      <Content active={active} />
    </ToastProvider>
  );
}

/** Waits for the strings and for the prefs client (it starts with the session, so a direct visit can come first). */
/** @param {{ active: string }} props */
export default function PreferencesPage({ active }) {
  useNamespaces(['prefs']);
  useInstallStyles('prefs', css);
  const ready = useI18n().has('prefs.page.title');
  const client = useOptionalPrefsClient();
  if (!ready || !client) return <Skeleton lines={6} />;
  return <Loaded active={active} />;
}
