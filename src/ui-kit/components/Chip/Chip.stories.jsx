import { KitFrame } from '../../test/kit-frame.jsx';
import { Chip } from './index.jsx';
import { Stack } from '../Stack/index.jsx';

export const Tones = () => (
  <KitFrame>
    <Stack>
      {['neutral', 'accent', 'success', 'warning', 'danger'].map((t) => (
        <Chip key={t} label={t} tone={/** @type {any} */ (t)} />
      ))}
    </Stack>
  </KitFrame>
);

export const Interactive = () => (
  <KitFrame>
    <Stack>
      <Chip label="Bug" color="#d13438" />
      <Chip label="Clickable" icon="tag" onClick={() => {}} />
      <Chip label="Removable" onRemove={() => {}} />
    </Stack>
  </KitFrame>
);
