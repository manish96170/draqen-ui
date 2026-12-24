import { StatusScreen } from '@/ui-kit';

/** The page of a customer tab whose route no feature has registered. */
export default function NotFound() {
  return <StatusScreen kind="not_found" />;
}
