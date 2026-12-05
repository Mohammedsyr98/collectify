import { zodResolver } from '@hookform/resolvers/zod';
import { Banknote, Globe2 } from 'lucide-react';
import { useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import {
  updateOwnerProfileRequestSchema,
  type OwnerProfile,
  type UpdateOwnerProfileRequest,
} from '@collectify/contracts';

import { supportedLocales, type SupportedLocale } from '@/shared/localization';
import { FormSelect } from '@/shared/ui/form';
import { useToast } from '@/shared/ui/toast';

import { useOwnerProfileUpdater } from '../model/useOwnerProfileUpdater';

const localeNameTranslationKeys = {
  ar: 'locale.arabic',
  en: 'locale.english',
  tr: 'locale.turkish',
} satisfies Record<SupportedLocale, string>;

export function OwnerPreferencesForm({
  ownerProfile,
}: {
  ownerProfile: OwnerProfile;
}) {
  const { i18n, t } = useTranslation();
  const { showToast } = useToast();
  const { isUpdating, updateOwnerProfile } = useOwnerProfileUpdater();
  const [saveError, setSaveError] = useState(false);
  const form = useForm<UpdateOwnerProfileRequest>({
    defaultValues: ownerProfile,
    resolver: zodResolver(updateOwnerProfileRequestSchema),
  });
  const { formState, handleSubmit, reset } = form;

  const savePreferences = async (request: UpdateOwnerProfileRequest) => {
    setSaveError(false);

    try {
      const updatedProfile = await updateOwnerProfile(request);
      reset(updatedProfile);
      const savedLanguageT = i18n.getFixedT(updatedProfile.preferredLanguage);
      showToast({
        variant: 'success',
        title: savedLanguageT('ownerPreferences.save.successTitle'),
        description: savedLanguageT('ownerPreferences.save.successDescription'),
      });
    } catch {
      setSaveError(true);
    }
  };

  return (
    <div className="mx-auto grid w-full max-w-2xl content-start gap-6">
      <header className="grid gap-1">
        <h1 className="m-0 text-[1.65rem] font-black leading-tight tracking-normal">
          {t('ownerPreferences.page.title')}
        </h1>
        <p className="m-0 text-[0.86rem] text-muted-foreground">
          {t('ownerPreferences.page.subtitle')}
        </p>
      </header>

      <section
        aria-labelledby="owner-preferences-section-title"
        className="grid content-start gap-5 rounded-md border border-border bg-card p-5 sm:p-6"
      >
        <h2
          className="m-0 text-[0.95rem] font-black text-card-foreground"
          id="owner-preferences-section-title"
        >
          {t('ownerPreferences.sectionTitle')}
        </h2>

        <FormProvider {...form}>
          <form
            aria-busy={isUpdating || undefined}
            aria-describedby={saveError ? 'owner-preferences-save-error' : undefined}
            className="grid gap-5"
            noValidate
            onSubmit={handleSubmit(savePreferences)}
          >
            <FormSelect<UpdateOwnerProfileRequest>
              disabled={isUpdating}
              icon={<Globe2 aria-hidden="true" size={16} strokeWidth={2.2} />}
              label={t('ownerPreferences.language.label')}
              name="preferredLanguage"
              options={supportedLocales.map((locale) => ({
                label: t(localeNameTranslationKeys[locale]),
                value: locale,
              }))}
            />
            <p className="-mt-4 m-0 text-[0.76rem] text-muted-foreground">
              {t('ownerPreferences.language.helper')}
            </p>

            <FormSelect<UpdateOwnerProfileRequest>
              dir="ltr"
              disabled={isUpdating}
              icon={<Banknote aria-hidden="true" size={16} strokeWidth={2.2} />}
              label={t('ownerPreferences.currency.label')}
              name="defaultCurrency"
              options={[
                { label: 'USD', value: 'USD' },
                { label: 'TRY', value: 'TRY' },
                { label: 'EUR', value: 'EUR' },
              ]}
            />
            <p className="-mt-4 m-0 text-[0.76rem] leading-[1.45] text-muted-foreground">
              {t('ownerPreferences.currency.helper')}
            </p>

            {saveError ? (
              <p
                className="m-0 text-[0.8rem] font-bold text-status-overdue-foreground"
                id="owner-preferences-save-error"
                role="alert"
              >
                {t('ownerPreferences.save.error')}
              </p>
            ) : null}

            <p className="sr-only" role="status">
              {isUpdating ? t('ownerPreferences.save.saving') : ''}
            </p>

            <div className="flex justify-end max-[640px]:justify-stretch">
              <button
                className="min-h-11 cursor-pointer rounded-[5px] border-0 bg-primary px-[18px] text-[0.84rem] font-extrabold text-primary-foreground transition duration-150 hover:-translate-y-px hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0 max-[640px]:w-full"
                disabled={!formState.isDirty || isUpdating}
                type="submit"
              >
                {isUpdating
                  ? t('ownerPreferences.save.saving')
                  : t('ownerPreferences.save.button')}
              </button>
            </div>
          </form>
        </FormProvider>
      </section>
    </div>
  );
}
