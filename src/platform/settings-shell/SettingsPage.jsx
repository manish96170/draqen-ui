import SettingsShell from './SettingsShell.jsx';
import { useEffect } from 'react';
import { useNavigate, useRoute } from '@/platform/router/react.jsx';
import { useSelector } from '@/platform/store/react.js';
import { selectSession } from '@/platform/store/session.js';
import { effectiveSection } from '../prefs-ui/page/sections.js';

/** @param {import('react').ComponentType<any>} Page */
export function wrapSettingsPage(Page) {
  function SettingsPage() {
    const { params, search, hash } = useRoute();
    const session = useSelector(selectSession);
    const navigate = useNavigate();
    const active = effectiveSection(params.section, session?.memberType);
    useEffect(() => {
      if (session?.status === 'ready' && params.section && params.section !== active)
        void navigate(`/preferences/${active}${search}${hash}`, { replace: true });
    }, [active, hash, navigate, params.section, search, session?.status]);
    return (
      <SettingsShell active={active}>
        <Page active={active} />
      </SettingsShell>
    );
  }
  return Object.assign(SettingsPage, { viewKey: 'settings' });
}
