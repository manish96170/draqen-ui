import { KitFrame } from '../../test/kit-frame.jsx';
import { Button } from '../Button/index.jsx';
import { Stack } from '../Stack/index.jsx';
import { Banner } from './index.jsx';

export const Tones = () => (
  <KitFrame>
    <Stack dir="col" align="stretch">
      {['neutral', 'info', 'success', 'warning', 'danger'].map((t) => (
        <Banner key={t} tone={/** @type {any} */ (t)} title={t}>
          Banner message text.
        </Banner>
      ))}
    </Stack>
  </KitFrame>
);

export const WithActionAndDismiss = () => (
  <KitFrame>
    <Banner
      tone="warning"
      title="Offline."
      actions={<Button size="sm">Retry</Button>}
      onDismiss={() => {}}
    >
      3 changes will sync when you are back online.
    </Banner>
  </KitFrame>
);

export const Rtl = () => (
  <KitFrame dir="rtl" theme="dark">
    <Banner tone="danger" title="Error." onDismiss={() => {}}>
      Could not save.
    </Banner>
  </KitFrame>
);
