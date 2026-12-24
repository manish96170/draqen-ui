import { KitFrame } from '../../test/kit-frame.jsx';
import { IconButton } from './index.jsx';
import { Stack } from '../Stack/index.jsx';

export const Variants = () => (
  <KitFrame>
    <Stack>
      {['ghost', 'secondary', 'primary', 'danger'].map((v) => (
        <IconButton key={v} icon="plus" label={v} variant={/** @type {any} */ (v)} />
      ))}
      <IconButton icon="star" label="Pressed" pressed />
      <IconButton icon="search" label="Small" size="sm" shortcut="Mod+K" />
      <IconButton icon="trash" label="Disabled" isDisabled />
    </Stack>
  </KitFrame>
);
