import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';

import { ownerPasswordRecoveryRequestSchema } from '@collectify/contracts';

import { isApiError } from '@/shared/api';
import { FormInput } from '@/shared/ui/form';
import { useAuthValidationErrorFormatter } from '../localization/useAuthValidationErrorFormatter';
import { requestOwnerPasswordRecovery } from '../api/request-owner-password-recovery';

const requestFormSchema = z.object({
  email: ownerPasswordRecoveryRequestSchema.shape.email,
});

type RequestFormValues = z.infer<typeof requestFormSchema>;

export function OwnerPasswordRecoveryRequestForm() {
  const [feedback, setFeedback] = useState<
    'success' | 'rateLimit' | 'error' | null
  >(null);
  const { t } = useTranslation();
  const formatValidationError = useAuthValidationErrorFormatter();
  const form = useForm<RequestFormValues>({
    defaultValues: { email: '' },
    resolver: zodResolver(requestFormSchema),
  });
  const mutation = useMutation({
    mutationFn: (request: RequestFormValues) =>
      requestOwnerPasswordRecovery({
        ...request,
        redirectTo: `${window.location.origin}/reset-password`,
      }),
    onError: (error) => {
      setFeedback(
        isApiError(error) && error.status === 429 ? 'rateLimit' : 'error',
      );
    },
    onSuccess: () => setFeedback('success'),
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
          autoComplete="email"
          formatError={formatValidationError}
          label={t('auth.passwordRecovery.request.emailLabel')}
          name="email"
          placeholder={t('auth.signIn.emailPlaceholder')}
          type="email"
        />

        {feedback ? (
          <p
            className="m-0 text-sm"
            role={feedback === 'success' ? 'status' : 'alert'}
          >
            {t(`auth.passwordRecovery.request.${feedback}`)}
          </p>
        ) : null}

        <button
          className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-[5px] border-0 bg-primary px-[18px] text-[0.84rem] font-extrabold text-primary-foreground transition duration-150 hover:brightness-95 disabled:cursor-wait disabled:opacity-70"
          disabled={mutation.isPending}
          type="submit"
        >
          {mutation.isPending
            ? t('auth.passwordRecovery.request.submitting')
            : t('auth.passwordRecovery.request.submit')}
        </button>
      </form>
    </FormProvider>
  );
}
