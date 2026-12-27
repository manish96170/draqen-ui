import { KitFrame } from '../../test/kit-frame.jsx';
import { SettingRow } from './index.jsx';
export const Overridden = () => (
  <KitFrame>
    <SettingRow label="Colour" source="overridden" onReset={() => {}}>
      <input aria-label="Colour" defaultValue="Blue" />
    </SettingRow>
  </KitFrame>
);
