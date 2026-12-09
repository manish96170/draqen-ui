import { Outlet } from '@/platform/router/react.jsx';
import { RouteBoundary } from './RouteBoundary.jsx';

/** The router `Outlet` inside a `RouteBoundary`: the one element the shell mounts for pages. @param {import('react').ComponentProps<typeof Outlet>} props */
export const RouteOutlet = (props) => (
  <RouteBoundary>
    <Outlet {...props} />
  </RouteBoundary>
);
