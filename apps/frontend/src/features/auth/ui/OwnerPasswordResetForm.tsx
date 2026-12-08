import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { z } from 'zod';

import {
  authValidationCode,
  ownerPasswordResetRequestSchema,
} from '@collectify/contracts';

import { isApiError } from '@/shared/api';
import { FormInput } from '@/shared/ui/form';
import { useToast } from '@/shared/ui/toast';
import { useAuthValidationErrorFormatter } from '../localization/useAuthValidationErrorFormatter';
import { resetOwnerPassword } from '../api/reset-owner-password';

const resetFormSchema = ownerPasswordResetRequestSchema
  .extend({
    confirmPassword: z
      .string()
      .min(1, authValidationCode.authPasswordConfirmationRequired),
  })
  .superRefine((values, context) => {
    if (values.newPassword !== values.confirmPassword) {
      context.addIssue({
        code: 'custom',
        message: authValidationCode.authPasswordConfirmationMismatch,
        path: ['confirmPassword'],
      });
    }
  });

type ResetFormValues = z.infer<typeof resetFormSchema>;

export function OwnerPasswordResetForm({
  token,
  onSuccess,
}: {
  token: string;
  onSuccess: () => void;
}) {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const [showRequestAnotherLink, setShowRequestAnotherLink] = useState(false);
  const formatValidationError = useAuthValidationErrorFormatter();
  const form = useForm<ResetFormValues>({
    defaultValues: {
      token,
      newPassword: '',
      confirmPassword: '',
    },
    resolver: zodResolver(resetFormSchema),
  });
  const mutation = useMutation({
    mutationFn: ({ token, newPassword }: ResetFormValues) =>
      resetOwnerPassword({ token, newPassword }),
    onError: (error) => {
      const isInvalidToken = isApiError(error) && error.code === 'INVALID_TOKEN';

      if (isInvalidToken) {
        setShowRequestAnotherLink(true);
      }

      showToast({
        variant: 'error',
        title: t(
          isInvalidToken
            ? 'auth.toast.passwordRecovery.reset.invalidTitle'
            : 'auth.toast.passwordRecovery.reset.errorTitle',
        ),
        description: t(
          isInvalidToken
            ? 'auth.passwordRecovery.reset.invalidDescription'
            : 'auth.passwordRecovery.reset.error',
        ),
      });
    },
    onSuccess: () => {
      showToast({
        variant: 'success',
        title: t('auth.toast.passwordRecovery.reset.successTitle'),
        description: t('auth.passwordRecovery.signInNotice'),
      });
      onSuccess();
    },
  });

  return (
    <FormProvider {...form}>
      <form
        className="grid gap-[13px]"
        noValidate
        onSubmit={form.handleSubmit((request) => {
          setShowRequestAnotherLink(false);
          mutation.mutate(request);
        })}
      >
        <FormInput
          autoComplete="new-password"
          formatError={formatValidationError}
          label={t('auth.passwordRecovery.reset.passwordLabel')}
          name="newPassword"
          type="password"
        />
        <FormInput
          autoComplete="new-password"
          formatError={formatValidationError}
          label={t('auth.passwordRecovery.reset.confirmationLabel')}
          name="confirmPassword"
          type="password"
        />

        <button
          className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-[5px] border-0 bg-primary px-[18px] text-[0.84rem] font-extrabold text-primary-foreground transition duration-150 hover:brightness-95 disabled:cursor-wait disabled:opacity-70"
          disabled={mutation.isPending}
          type="submit"
        >
          {mutation.isPending
            ? t('auth.passwordRecovery.reset.submitting')
            : t('auth.passwordRecovery.reset.submit')}
        </button>

        {showRequestAnotherLink ? (
          <Link to="/forgot-password">
            {t('auth.passwordRecovery.reset.requestAnother')}
          </Link>
        ) : null}
      </form>
    </FormProvider>
  );
}
