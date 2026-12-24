import { KitFrame } from '../../test/kit-frame.jsx';
import { SplitPane } from './index.jsx';

export const Default = () => (
  <KitFrame>
    <SplitPane side={<div>Preview</div>}>
      <div>Main content</div>
    </SplitPane>
  </KitFrame>
);

/** Narrow container: the side pane stacks below the main content. */
export const Narrow = () => (
  <KitFrame>
    <div style={{ width: 360 }}>
      <SplitPane sideWidth="12rem" side={<div>Preview</div>}>
        <div>Main content</div>
      </SplitPane>
    </div>
  </KitFrame>
);
