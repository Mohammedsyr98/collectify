import { useRef } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import type { DebtResponse } from '@collectify/contracts';

import type { PaidScheduleItemConstraint } from '../../model/debt-draft';
import { FormInput } from '@/shared/ui/form';
import type { DebtDraft } from '../../model/debt-draft';
import { InstallmentPlanFields } from './InstallmentPlanFields';

export function DebtPlanFields({
  addInstallmentDisabled,
  formatError,
  isPlanSelectionDisabled,
  isSubmitting,
  lockedSummary,
  mode,
  installmentPaymentsById,
  savedScheduleItems,
}: {
  addInstallmentDisabled: boolean;
  formatError: (error: string) => string;
  isPlanSelectionDisabled: boolean;
  isSubmitting: boolean;
  lockedSummary?: string;
  mode: 'create' | 'edit';
  installmentPaymentsById: ReadonlyMap<string, PaidScheduleItemConstraint>;
  savedScheduleItems: DebtResponse['scheduleItems'];
}) {
  const { t } = useTranslation();
  const { control, setValue } = useFormContext<DebtDraft>();
  const paymentPlan = useWatch({ control, name: 'paymentPlan' });
  const installmentMode = useWatch({ control, name: 'installmentPlan.mode' });
  const onePaymentDueDate = useWatch({
    control,
    name: 'onePayment.dueDate',
  });
  const installmentActivated = useRef(false);

  const selectPaymentPlan = (value: DebtDraft['paymentPlan']) => {
    if (value === 'installment' && !installmentActivated.current) {
      installmentActivated.current = true;

      if (onePaymentDueDate) {
        setValue('installmentPlan.automatic.firstInstallmentDueDate', onePaymentDueDate);
      }
    }

    setValue('paymentPlan', value);
  };

  return (
    <div className="grid gap-[13px]">
      <fieldset className="m-0 border-0 p-0" disabled={isSubmitting}>
        <legend className="mb-6 p-0 text-[0.73rem] font-bold leading-[1.3] text-card-foreground">
          {t('debts.form.paymentPlanLabel')}
        </legend>
        <div
          aria-label={t('debts.form.paymentPlanLabel')}
          aria-disabled={isSubmitting || isPlanSelectionDisabled || undefined}
          className="grid grid-cols-2 gap-2 max-[430px]:grid-cols-1"
          role="group"
        >
          {([
            {
              value: 'onePayment',
              label: t('debts.form.onePaymentOption'),
              description: t('debts.form.onePaymentOptionDescription'),
            },
            {
              value: 'installment',
              label: t('debts.form.installmentsOption'),
              description: t('debts.form.installmentsOptionDescription'),
            },
          ] as const).map((option) => {
            const selected = paymentPlan === option.value;

            return (
              <button
                aria-describedby={`debt-plan-${option.value}-description`}
                aria-label={option.label}
                aria-pressed={selected}
                className={[
                  'flex min-h-[66px] items-start gap-2.5 rounded-[5px] border px-3 py-3 text-start transition',
                  selected
                    ? 'border-primary/40 bg-accent/70 text-foreground shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--primary)_30%,var(--border))]'
                    : 'border-border bg-card text-foreground hover:bg-muted',
                  isSubmitting || isPlanSelectionDisabled
                    ? 'cursor-not-allowed opacity-60'
                    : 'cursor-pointer',
                ].join(' ')}
                disabled={isSubmitting || isPlanSelectionDisabled}
                key={option.value}
                onClick={() => selectPaymentPlan(option.value)}
                type="button"
              >
                <span
                  aria-hidden="true"
                  className={[
                    'mt-0.5 inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border',
                    selected ? 'border-primary' : 'border-muted-foreground/60',
                  ].join(' ')}
                >
                  {selected ? <span className="h-2 w-2 rounded-full bg-primary" /> : null}
                </span>
                <span className="grid gap-1">
                  <span className="text-[0.76rem] font-extrabold leading-tight">{option.label}</span>
                  <span
                    className="text-[0.68rem] leading-[1.35] text-muted-foreground"
                    id={`debt-plan-${option.value}-description`}
                  >
                    {option.description}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>

      {lockedSummary ? (
        <p className="m-0 text-[0.68rem] leading-[1.4] text-muted-foreground">
          {lockedSummary}
        </p>
      ) : null}
      {paymentPlan === 'onePayment' ? (
        <>
          <FormInput<DebtDraft>
            disabled={isSubmitting}
            frameClassName="bg-card"
            formatError={formatError}
            label={t('debts.form.dueDateLabel')}
            name="onePayment.dueDate"
            type="date"
          />
          <p className="m-0 mt-[-5px] text-[0.68rem] leading-[1.45] text-muted-foreground">
            {t('debts.form.onePaymentDefaultHelper')}
          </p>
          <div aria-hidden="true" className="mt-1 border-t border-border" />
        </>
      ) : (
        <div className={installmentMode === 'manual' ? 'border-t border-border pt-5' : ''}>
          <InstallmentPlanFields
            allowScheduleGeneration={mode === 'create'}
            addInstallmentDisabled={addInstallmentDisabled}
            formatError={formatError}
            isSubmitting={isSubmitting}
            installmentPaymentsById={installmentPaymentsById}
            savedScheduleItems={savedScheduleItems}
          />
        </div>
      )}
    </div>
  );
}
