// The Preferences page (F26 9.10): tabs over the sections, the active one in the content area (embedded mode has no
// modal). Lazy chunk: it loads on the first visit to `/preferences`. Sections that are not built yet say so.
import { lazy, Suspense, useId } from 'react';
import { useI18n, useNamespaces, useT } from '@/platform/i18n/react.js';
import { useNavigate, useParams } from '@/platform/router/react.jsx';
import { useInstallStyles } from '@/platform/shell/styles-context.js';
import { EmptyState, Skeleton, TabPanel, Tabs, ToastProvider } from '@/ui-kit';
import { usePrefs } from '../prefs-context.js';
import { DEFAULT_SECTION, SECTIONS, sectionIds } from './sections.js';
import { useSaveFeedback } from './use-save-feedback.js';
import css from './prefs.css?dq';

const BUILT = { appearance: lazy(() => import('./AppearanceSection.jsx')) };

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

function Content() {
  const t = useT();
  const navigate = useNavigate();
  const idBase = useId();
  const { section } = useParams();
  const active = sectionIds.includes(section) ? section : DEFAULT_SECTION;
  const saved = useSaveFeedback();
  // i18n-key: prefs.section.appearance.label, prefs.section.notifications.label, prefs.section.shortcuts.label, prefs.section.behaviour.label, prefs.section.account.label, prefs.section.translation.label, prefs.section.accessibility.label, prefs.section.layout.label
  const items = SECTIONS.map((s) => ({ id: s.id, label: t(`prefs.section.${s.id}.label`) }));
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
      <p className="dq-prefs__saved" role="status">
        {saved}
      </p>
    </div>
  );
}

/** Waits for the prefs client (it starts with the session) before showing controls. */
export default function PreferencesPage() {
  useNamespaces(['prefs']);
  useInstallStyles('prefs', css);
  const t = useT();
  const { status } = usePrefs();
  const ready = useI18n().has('prefs.page.title');
  if (!ready) return <Skeleton lines={6} />;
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
      <Content />
    </ToastProvider>
  );
}
