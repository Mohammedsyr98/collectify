import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate } from 'react-router';

import { OwnerPasswordResetForm } from '@/features/auth';
import { sessionCache } from '@/entities/session';
import { useToast } from '@/shared/ui/toast';

import { AuthShell } from './ui/AuthShell';

export function ResetOwnerPasswordPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const search = new URLSearchParams(location.search);
  const token = search.get('token');
  const isInvalidLink = !token || search.get('error') === 'INVALID_TOKEN';
  const { t } = useTranslation();
  const { showToast } = useToast();

  function handleSuccess() {
    sessionCache.setSignedOut(queryClient);
    showToast({
      variant: 'success',
      title: t('auth.toast.passwordRecovery.reset.successTitle'),
      description: t('auth.passwordRecovery.signInNotice'),
    });
    navigate('/', { replace: true });
  }

  return (
    <AuthShell
      subtitle={t(
        isInvalidLink
          ? 'auth.passwordRecovery.reset.invalidDescription'
          : 'auth.passwordRecovery.reset.subtitle',
      )}
      title={t(
        isInvalidLink
          ? 'auth.passwordRecovery.reset.invalidTitle'
          : 'auth.passwordRecovery.reset.title',
      )}
    >
      {isInvalidLink ? (
        <>
          <p className="m-0 text-sm" role="alert">
            {t('auth.passwordRecovery.reset.invalidDescription')}
          </p>
          <Link
            className="mt-4 justify-self-start text-sm font-semibold text-primary underline-offset-4 hover:underline"
            to="/forgot-password"
          >
            {t('auth.passwordRecovery.reset.requestAnother')}
          </Link>
        </>
      ) : token ? (
        <OwnerPasswordResetForm token={token} onSuccess={handleSuccess} />
      ) : null}
    </AuthShell>
  );
}
