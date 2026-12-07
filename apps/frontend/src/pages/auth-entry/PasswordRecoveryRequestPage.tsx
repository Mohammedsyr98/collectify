import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { OwnerPasswordRecoveryRequestForm } from '@/features/auth';

import { AuthShell } from './ui/AuthShell';

export function PasswordRecoveryRequestPage() {
  const { t } = useTranslation();

  return (
    <AuthShell
      subtitle={t('auth.passwordRecovery.request.subtitle')}
      title={t('auth.passwordRecovery.request.title')}
    >
      <OwnerPasswordRecoveryRequestForm />
      <Link
        className="mt-4 justify-self-start text-sm font-semibold text-primary underline-offset-4 hover:underline"
        state={{ authMode: 'sign-in' }}
        to="/"
      >
        {t('auth.passwordRecovery.request.backToSignIn')}
      </Link>
    </AuthShell>
  );
}
