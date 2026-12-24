import { KitFrame } from '../../test/kit-frame.jsx';
import { Button } from './index.jsx';
import { Stack } from '../Stack/index.jsx';

export const Variants = () => (
  <KitFrame>
    <Stack>
      {['primary', 'secondary', 'ghost', 'danger', 'link'].map((v) => (
        <Button key={v} variant={/** @type {any} */ (v)}>
          {v}
        </Button>
      ))}
    </Stack>
  </KitFrame>
);

export const Sizes = () => (
  <KitFrame>
    <Stack>
      {['sm', 'md', 'lg'].map((s) => (
        <Button key={s} size={/** @type {any} */ (s)}>
          {s}
        </Button>
      ))}
    </Stack>
  </KitFrame>
);

export const States = () => (
  <KitFrame>
    <Stack>
      <Button isDisabled>Disabled</Button>
      <Button loading>Loading</Button>
      <Button pressed>Toggled</Button>
      <Button icon="plus" variant="primary" shortcut="c">
        New
      </Button>
    </Stack>
  </KitFrame>
);

export const Dark = () => (
  <KitFrame theme="dark">
    <Stack>
      <Button variant="primary">Primary</Button>
      <Button>Secondary</Button>
      <Button variant="danger">Danger</Button>
    </Stack>
  </KitFrame>
);
