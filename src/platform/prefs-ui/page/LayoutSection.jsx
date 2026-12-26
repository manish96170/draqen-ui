import { useId } from 'react';
import { useT } from '@/platform/i18n/react.js';
import { Button } from '@/ui-kit';
import { usePrefs, usePrefsClient } from '../prefs-context.js';
import { getLayoutStore } from '../prefs-layout-store.js';
import { LockHint } from './PrefField.jsx';

export default function LayoutSection() {
  const t = useT();
  const store = getLayoutStore(usePrefsClient());
  const prefs = usePrefs();
  const locked = prefs.locked.includes('shell_layout');
  const lockId = useId();
  return (
    <div className="dq-prefs__section">
      <div>
        <Button
          aria-disabled={!store || locked}
          aria-describedby={locked ? lockId : undefined}
          onPress={() => {
            if (store && !locked) store.set(null);
          }}
        >
          {t('prefs.layout.reset_sidebar')}
        </Button>
      </div>
      {locked ? (
        <p id={lockId}>
          <LockHint source={prefs.sources.shell_layout} />
        </p>
      ) : null}
    </div>
  );
}
