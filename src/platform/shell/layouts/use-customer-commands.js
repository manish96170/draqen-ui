import { useEffect } from 'react';
import { useT } from '@/platform/i18n/react.js';
import { useNavigate } from '@/platform/router/react.jsx';
import { customerSource } from './customer-nav.js';

/** Registers the three portal destinations in the command menu while the customer layout is shown.
 * @param {import('@/platform/command/registry.js').CommandRegistry | undefined} commands */
export function useCustomerCommands(commands) {
  const t = useT();
  const navigate = useNavigate();
  useEffect(() => commands?.register(customerSource(t, navigate)), [commands, t, navigate]);
}
