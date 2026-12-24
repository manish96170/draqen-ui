import { KitFrame } from '../../test/kit-frame.jsx';
import { Button } from '../Button/index.jsx';
import { EmptyState } from './index.jsx';

export const NoResults = () => (
  <KitFrame>
    <EmptyState
      title="No issues match these filters"
      description="Try removing a filter."
      action={<Button>Clear filters</Button>}
    />
  </KitFrame>
);

export const Locked = () => (
  <KitFrame>
    <EmptyState tone="locked" title="Private project" description="Ask an admin for access." />
  </KitFrame>
);

export const ErrorCompact = () => (
  <KitFrame>
    <EmptyState
      compact
      tone="error"
      title="Could not load"
      code="req_8f3a"
      action={<Button>Retry</Button>}
    />
  </KitFrame>
);
