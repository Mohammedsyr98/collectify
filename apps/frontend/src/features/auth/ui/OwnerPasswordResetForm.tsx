import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { z } from 'zod';

import {
  authValidationCode,
  ownerPasswordPolicy,
} from '@collectify/contracts';

import { isApiError } from '@/shared/api';
import { FormInput } from '@/shared/ui/form';
import { useAuthValidationErrorFormatter } from '../localization/useAuthValidationErrorFormatter';
import { resetOwnerPassword } from '../api/reset-owner-password';

const resetFormSchema = z
  .object({
    token: z.string().min(1),
    newPassword: z
      .string()
      .min(
        ownerPasswordPolicy.minLength,
        authValidationCode.authSignUpPasswordLength,
      )
      .max(
        ownerPasswordPolicy.maxLength,
        authValidationCode.authSignUpPasswordLength,
      ),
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
  const [feedback, setFeedback] = useState<'invalid' | 'error' | null>(null);
  const { t } = useTranslation();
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
      setFeedback(
        isApiError(error) && error.status === 400 ? 'invalid' : 'error',
      );
    },
    onSuccess,
  });

  return (
    <FormProvider {...form}>
      <form
        className="grid gap-[13px]"
        noValidate
        onSubmit={form.handleSubmit((request) => {
          setFeedback(null);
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

        {feedback ? (
          <p className="m-0 text-sm" role="alert">
            {t(`auth.passwordRecovery.reset.${feedback}`)}
          </p>
        ) : null}

        <button
          className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-[5px] border-0 bg-primary px-[18px] text-[0.84rem] font-extrabold text-primary-foreground transition duration-150 hover:brightness-95 disabled:cursor-wait disabled:opacity-70"
          disabled={mutation.isPending}
          type="submit"
        >
          {mutation.isPending
            ? t('auth.passwordRecovery.reset.submitting')
            : t('auth.passwordRecovery.reset.submit')}
        </button>

        {feedback === 'invalid' ? (
          <Link to="/forgot-password">
            {t('auth.passwordRecovery.reset.requestAnother')}
          </Link>
        ) : null}
      </form>
    </FormProvider>
  );
}
