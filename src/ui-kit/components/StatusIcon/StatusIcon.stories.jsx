import { KitFrame } from '../../test/kit-frame.jsx';
import { Stack } from '../Stack/index.jsx';
import { STATUS_CATEGORIES, StatusIcon } from './index.jsx';

export const Categories = () => (
  <KitFrame>
    <Stack gap="5">
      {STATUS_CATEGORIES.map((c) => (
        <StatusIcon key={c} category={c} size="lg" />
      ))}
    </Stack>
  </KitFrame>
);

export const StartedProgress = () => (
  <KitFrame theme="dark">
    <Stack gap="5">
      {[0, 0.25, 0.5, 0.75, 1].map((p) => (
        <StatusIcon key={p} category="started" progress={p} size="lg" />
      ))}
    </Stack>
  </KitFrame>
);

export const HighContrast = () => (
  <KitFrame theme="high-contrast">
    <Stack gap="5">
      {STATUS_CATEGORIES.map((c) => (
        <StatusIcon key={c} category={c} />
      ))}
    </Stack>
  </KitFrame>
);
