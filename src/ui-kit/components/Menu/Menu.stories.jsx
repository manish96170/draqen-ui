import { KitFrame } from '../../test/kit-frame.jsx';
import { Button } from '../Button/index.jsx';
import { ContextMenu, Menu } from './index.jsx';

const items = [
  { id: 'a', label: 'Assign to me', icon: 'user', shortcut: 'I' },
  { id: 'b', label: 'Copy link', icon: 'link' },
  { separator: true },
  { id: 'c', label: 'Archived (disabled)', disabled: true },
  {
    id: 'm',
    label: 'Move to',
    items: [
      { id: 'm1', label: 'Backlog' },
      { id: 'm2', label: 'Done' },
    ],
  },
  { id: 'v', label: 'Show closed', checked: true },
  { id: 'd', label: 'Delete', icon: 'trash', danger: true, shortcut: 'Mod+Backspace' },
];

export const ButtonMenu = () => (
  <KitFrame>
    <Menu label="Actions" trigger={<Button icon="more">Actions</Button>} items={items} />
  </KitFrame>
);

export const RightClick = () => (
  <KitFrame>
    <ContextMenu items={items} label="Row">
      <div style={{ padding: 40, border: '1px dashed gray' }}>Right-click here</div>
    </ContextMenu>
  </KitFrame>
);

export const Rtl = () => (
  <KitFrame dir="rtl">
    <Menu label="Actions" trigger={<Button>Actions</Button>} items={items} />
  </KitFrame>
);
