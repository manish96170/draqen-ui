import { useT } from '@/platform';

export function Loading() {
  const t = useT();
  return (
    <p className="dq-auth-loading" role="status">
      {t('auth.gate.loading')}
    </p>
  );
}
