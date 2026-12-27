import { KitFrame } from '../../test/kit-frame.jsx';
import { SourceBadge } from './index.jsx';
export const Sources = () => (
  <KitFrame>
    <SourceBadge from="Workspace" />
    <SourceBadge source="overridden" />
    <SourceBadge source="locked" />
  </KitFrame>
);
