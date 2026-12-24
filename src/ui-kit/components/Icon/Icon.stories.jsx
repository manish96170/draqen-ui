import { KitFrame } from '../../test/kit-frame.jsx';
import { ICON_NAMES, Icon } from './index.jsx';
import { Stack } from '../Stack/index.jsx';

export const All = () => (
  <KitFrame>
    <Stack wrap gap="5">
      {ICON_NAMES.map((n) => (
        <Icon key={n} name={n} size={20} />
      ))}
    </Stack>
  </KitFrame>
);
