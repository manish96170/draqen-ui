import { KitFrame } from '../../test/kit-frame.jsx';
import { Avatar } from './index.jsx';
import { AvatarStack } from './AvatarStack.jsx';
import { Stack } from '../Stack/index.jsx';

const people = ['Ada Lovelace', 'Grace Hopper', 'Linus Torvalds', 'Alan Turing', 'Maria Curie'].map(
  (name, i) => ({ id: `u${i}`, name }),
);

export const Sizes = () => (
  <KitFrame>
    <Stack>
      {[16, 20, 24, 32, 48].map((s) => (
        <Avatar key={s} name="Ada Lovelace" size={s} />
      ))}
      <Avatar size={24} />
      <Avatar name="Team" shape="square" size={24} />
    </Stack>
  </KitFrame>
);

export const Stacked = () => (
  <KitFrame>
    <Stack gap="5">
      <AvatarStack people={people} />
      <AvatarStack people={people.slice(0, 2)} size={32} />
    </Stack>
  </KitFrame>
);

export const Rtl = () => (
  <KitFrame dir="rtl">
    <AvatarStack people={people} />
  </KitFrame>
);
