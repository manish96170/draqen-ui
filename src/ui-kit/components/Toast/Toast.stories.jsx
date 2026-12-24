import { KitFrame } from '../../test/kit-frame.jsx';
import { Button } from '../Button/index.jsx';
import { Stack } from '../Stack/index.jsx';
import { ToastProvider, useToast } from './index.jsx';

function Demo() {
  const { push } = useToast();
  return (
    <Stack>
      <Button
        onPress={() =>
          push({
            title: 'Issue archived',
            undo: () => push({ title: 'Restored', kind: 'success' }),
          })
        }
      >
        With undo
      </Button>
      <Button onPress={() => push({ title: 'Saved', kind: 'success' })}>Success</Button>
      <Button
        onPress={() =>
          push({
            title: 'Could not save',
            body: 'The server did not answer.',
            kind: 'error',
            action: { label: 'Retry', onPress: () => {} },
          })
        }
      >
        Error (stays)
      </Button>
    </Stack>
  );
}

/** Hover or focus a toast to pause its timer (WCAG 2.2.1); errors never time out. */
export const Basic = () => (
  <KitFrame>
    <ToastProvider>
      <Demo />
    </ToastProvider>
  </KitFrame>
);
