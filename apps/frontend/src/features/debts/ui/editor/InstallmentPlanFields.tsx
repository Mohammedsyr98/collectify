import { useEffect } from 'react';
import { CalendarDays } from 'lucide-react';
import { useController, useFieldArray, useFormContext, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import {
  allocateInstallmentAmounts,
  getInstallmentDueDateRange,
  summarizeDebtPlanAmounts,
  type InstallmentDueDateRange,
} from '@collectify/domain/debt-plan';
import { parseMoney } from '@collectify/domain/money';

import { formatCurrencyAmount, useLocalization } from '@/shared/localization';
import { FormInput } from '@/shared/ui/form';
import { SegmentedControl } from '@/shared/ui/segmented-control';
import {
  buildAutomaticSchedulePreview,
  getManualScheduleMaximum,
  type DebtDraft,
  type PaidScheduleItemConstraint,
} from '../../model/debt-draft';
import { InstallmentSchedulePreview } from './InstallmentSchedulePreview';

export function InstallmentPlanFields({
  allowScheduleGeneration,
  addInstallmentDisabled,
  formatError,
  isSubmitting,
  installmentPaymentsById,
}: {
  allowScheduleGeneration: boolean;
  addInstallmentDisabled: boolean;
  formatError: (error: string) => string;
  isSubmitting: boolean;
  installmentPaymentsById: ReadonlyMap<string, PaidScheduleItemConstraint>;
}) {
  const { t } = useTranslation();
  const { locale } = useLocalization();
  const {
    control,
    formState: { errors, isSubmitted },
    setValue,
    trigger,
  } = useFormContext<DebtDraft>();
  const mode = useWatch({ control, name: 'installmentPlan.mode' });
  const totalAmount = useWatch({ control, name: 'totalAmount' });
  const currency = useWatch({ control, name: 'currency' });
  const automatic = useWatch({ control, name: 'installmentPlan.automatic' });
  const manualScheduleItems = useWatch({
    control,
    name: 'installmentPlan.manual.scheduleItems',
  });
  const frequencyField = useController({
    control,
    name: 'installmentPlan.automatic.frequency',
  }).field;
  const { append, fields, remove, replace } = useFieldArray({
    control,
    name: 'installmentPlan.manual.scheduleItems',
  });
  const schedulePreview = buildAutomaticSchedulePreview({
    automatic,
    totalAmount,
  });
  const manualPlanErrors = Object.values(
    errors.installmentPlan?.manual?.scheduleItems?.root?.types ?? {},
  )
    .flat()
    .filter((message): message is string => typeof message === 'string');

  useEffect(() => {
    if (!isSubmitted || mode !== 'manual') {
      return;
    }

    void trigger('installmentPlan.manual.scheduleItems');
  }, [isSubmitted, manualScheduleItems, mode, totalAmount, trigger]);

  const customize = () => {
    if (schedulePreview === undefined) {
      return;
    }

    replace(
      schedulePreview.scheduleItems.map(({ amount, dueDate }) => ({
        amount,
        dueDate,
      })),
    );
    setValue('installmentPlan.mode', 'manual');
  };

  const reset = () => {
    replace([]);
    setValue('installmentPlan.mode', 'automatic');
  };

  const equalSplitAmounts = getEqualSplitAmountsRespectingPayments(
    totalAmount,
    manualScheduleItems ?? [],
    installmentPaymentsById,
  );

  const splitAmountsEqually = () => {
    if (equalSplitAmounts === undefined) {
      return;
    }

    equalSplitAmounts.forEach((amount, index) => {
      setValue(`installmentPlan.manual.scheduleItems.${index}.amount`, amount, {
        shouldDirty: true,
        shouldValidate: isSubmitted,
      });
    });
  };

  const maximum = getManualScheduleMaximum(totalAmount);
  const minimumInstallmentCount = 2;
  const isAddDisabled =
    isSubmitting || addInstallmentDisabled || maximum === undefined || fields.length >= maximum;
  const isSplitDisabled = isSubmitting || equalSplitAmounts === undefined;
  const manualCountGuidance =
    maximum === undefined || maximum < minimumInstallmentCount
      ? t('debts.form.installmentsUnavailable')
      : t('debts.form.installmentCountGuidance', {
          maximum,
          minimum: minimumInstallmentCount,
        });

  return (
    <div className="grid gap-[13px]">
      {mode === 'automatic' ? (
        <>
          <FormInput<DebtDraft>
            disabled={isSubmitting}
            formatError={formatError}
            inputMode="numeric"
            label={t('debts.form.installmentCountLabel')}
            name="installmentPlan.automatic.installmentCount"
            type="text"
          />
          <fieldset className="m-0 grid gap-[5px] border-0 p-0" disabled={isSubmitting}>
            <legend className="p-0 text-[0.73rem] font-bold leading-[1.3] text-card-foreground">
              {t('debts.form.frequencyLabel')}
            </legend>
            <SegmentedControl
              ariaLabel={t('debts.form.frequencyLabel')}
              disabled={isSubmitting}
              onChange={(value: 'weekly' | 'monthly') => frequencyField.onChange(value)}
              options={[
                {
                  label: t('debts.form.weeklyOption'),
                  value: 'weekly',
                },
                {
                  label: t('debts.form.monthlyOption'),
                  value: 'monthly',
                },
              ]}
              value={frequencyField.value}
            />
          </fieldset>
          <FormInput<DebtDraft>
            disabled={isSubmitting}
            formatError={formatError}
            icon={<CalendarDays aria-hidden="true" size={16} strokeWidth={2.2} />}
            label={t('debts.form.firstInstallmentDueDateLabel')}
            name="installmentPlan.automatic.firstInstallmentDueDate"
            type="date"
          />
          <InstallmentSchedulePreview
            currency={currency}
            disabled={isSubmitting}
            onCustomize={customize}
            schedulePreview={schedulePreview}
          />
        </>
      ) : (
        <section className="grid gap-3">
          {allowScheduleGeneration ? (
            <button
              className="min-h-10 cursor-pointer rounded-[5px] border border-border bg-background px-3 text-[0.78rem] font-extrabold text-foreground transition duration-150 hover:bg-muted disabled:cursor-wait disabled:opacity-70"
              disabled={isSubmitting}
              onClick={reset}
              type="button"
            >
              {t('debts.form.resetToAutomaticSchedule')}
            </button>
          ) : null}
          <p
            className="m-0 text-[0.72rem] leading-[1.35] text-muted-foreground"
            id="manual-installment-count-guidance"
          >
            {manualCountGuidance}
          </p>
          {!allowScheduleGeneration ? (
            <button
              className="min-h-10 cursor-pointer rounded-[5px] border border-border bg-background px-3 text-[0.78rem] font-extrabold text-foreground transition duration-150 hover:bg-muted disabled:cursor-not-allowed disabled:opacity-60"
              disabled={isSplitDisabled}
              onClick={splitAmountsEqually}
              type="button"
            >
              {t('debts.form.splitAmountsEqually')}
            </button>
          ) : null}
          <div className="grid gap-3">
            {fields.map((field, index) => {
              const dateBounds = getManualDateBounds(manualScheduleItems, index);
              const installmentPayment =
                field.savedScheduleItemId === undefined
                  ? undefined
                  : installmentPaymentsById.get(field.savedScheduleItemId);
              const installmentHasPayments = installmentPayment !== undefined;
              const fullyPaidAmount = installmentPayment?.paymentState === 'paid';
              const baseAmountLabel = t('debts.form.installmentAmountFieldLabel', {
                number: index + 1,
              });
              const amountLabel = getInstallmentAmountLabel(
                installmentPayment,
                baseAmountLabel,
                (label) => t('debts.form.installmentPaidAmountLabel', { label }),
                (label, paidAmount) =>
                  t('debts.form.installmentMinimumAmountLabel', {
                    label,
                    amount: formatCurrencyAmount(paidAmount, currency, locale),
                  }),
              );

              return (
                <div className="grid gap-2" key={field.id}>
                  <FormInput<DebtDraft>
                    className={
                      fullyPaidAmount
                        ? 'read-only:cursor-not-allowed read-only:text-muted-foreground'
                        : undefined
                    }
                    disabled={isSubmitting}
                    formatError={formatError}
                    inputMode="decimal"
                    label={amountLabel}
                    name={`installmentPlan.manual.scheduleItems.${index}.amount`}
                    readOnly={fullyPaidAmount}
                    type="text"
                  />
                  <FormInput<DebtDraft>
                    disabled={isSubmitting}
                    formatError={formatError}
                    label={t('debts.form.installmentDueDateFieldLabel', { number: index + 1 })}
                    max={dateBounds.latestDueDate}
                    min={dateBounds.earliestDueDate}
                    name={`installmentPlan.manual.scheduleItems.${index}.dueDate`}
                    type="date"
                  />
                  <button
                    aria-describedby={
                      installmentHasPayments
                        ? 'manual-installment-count-guidance debt-payment-restriction-notice'
                        : 'manual-installment-count-guidance'
                    }
                    aria-label={t('debts.form.removeInstallment', { number: index + 1 })}
                    className="min-h-9 cursor-pointer rounded-[5px] border border-border bg-background px-3 text-[0.75rem] font-extrabold text-foreground transition duration-150 hover:bg-muted disabled:cursor-not-allowed disabled:opacity-60"
                    disabled={
                      isSubmitting || fields.length <= 2 || installmentHasPayments
                    }
                    onClick={() => remove(index)}
                    type="button"
                  >
                    {t('debts.form.removeInstallment', { number: index + 1 })}
                  </button>
                </div>
              );
            })}
          </div>
          <ManualInstallmentSummary
            currency={currency}
            formatError={formatError}
            planErrors={manualPlanErrors}
            scheduleItems={manualScheduleItems}
            totalAmount={totalAmount}
          />
          <button
            aria-describedby="manual-installment-count-guidance"
            className="min-h-10 cursor-pointer rounded-[5px] border border-border bg-background px-3 text-[0.78rem] font-extrabold text-foreground transition duration-150 hover:bg-muted disabled:cursor-not-allowed disabled:opacity-60"
            disabled={isAddDisabled}
            onClick={() => append({ amount: '', dueDate: '' })}
            type="button"
          >
            {t('debts.form.addInstallment')}
          </button>
        </section>
      )}
    </div>
  );
}

function getEqualSplitAmountsRespectingPayments(
  totalAmount: string,
  scheduleItems: DebtDraft['installmentPlan']['manual']['scheduleItems'],
  installmentPaymentsById: ReadonlyMap<string, PaidScheduleItemConstraint>,
): readonly string[] | undefined {
  let amounts: readonly string[];
  try {
    amounts = allocateInstallmentAmounts(totalAmount, scheduleItems.length);
  } catch {
    return undefined;
  }

  const respectsPaymentConstraints = amounts.every((amount, index) => {
    const savedScheduleItemId = scheduleItems[index]?.savedScheduleItemId;
    const payment =
      savedScheduleItemId === undefined
        ? undefined
        : installmentPaymentsById.get(savedScheduleItemId);
    if (payment === undefined) {
      return true;
    }

    const proposedAmount = parseMoney(amount);
    const paidAmount = parseMoney(payment.paidAmount);
    const currentAmount = parseMoney(payment.amount);
    const isFullyPaid = payment.paymentState === 'paid';

    return proposedAmount >= paidAmount && (!isFullyPaid || proposedAmount === currentAmount);
  });

  return respectsPaymentConstraints ? amounts : undefined;
}

function getInstallmentAmountLabel(
  payment: PaidScheduleItemConstraint | undefined,
  baseLabel: string,
  getPaidLabel: (label: string) => string,
  getMinimumLabel: (label: string, paidAmount: string) => string,
): string {
  if (payment?.paymentState === 'paid') {
    return getPaidLabel(baseLabel);
  }

  if (payment?.paymentState === 'partiallyPaid') {
    return getMinimumLabel(baseLabel, payment.paidAmount);
  }

  return baseLabel;
}

function ManualInstallmentSummary({
  currency,
  formatError,
  planErrors,
  scheduleItems,
  totalAmount,
}: {
  currency: DebtDraft['currency'];
  formatError: (error: string) => string;
  planErrors: readonly string[];
  scheduleItems: DebtDraft['installmentPlan']['manual']['scheduleItems'];
  totalAmount: string;
}) {
  const { t } = useTranslation();
  const { locale } = useLocalization();
  const parsedTotalAmount = parseSummaryAmount(totalAmount);
  const parsedScheduleAmounts = scheduleItems.flatMap(({ amount }) => {
    const parsedAmount = parseSummaryAmount(amount);
    return parsedAmount === undefined ? [] : [parsedAmount];
  });
  const summary =
    parsedTotalAmount !== undefined &&
    scheduleItems.length > 0 &&
    parsedScheduleAmounts.length === scheduleItems.length
      ? summarizeDebtPlanAmounts({
          scheduleAmounts: parsedScheduleAmounts,
          totalAmount: parsedTotalAmount,
        })
      : undefined;

  return (
    <section
      aria-label={t('debts.form.installmentSummaryLabel')}
      aria-live="polite"
      className="grid gap-2 rounded-[5px] border border-border bg-background p-3"
    >
      <h3 className="m-0 text-[0.78rem] font-black text-foreground">
        {t('debts.form.installmentSummaryLabel')}
      </h3>
      {summary === undefined ? (
        <p className="m-0 text-[0.75rem] leading-[1.4] text-muted-foreground">
          {t('debts.form.installmentSummaryUnavailable')}
        </p>
      ) : (
        <dl className="m-0 grid gap-1 text-[0.75rem]">
          <SummaryRow
            label={t('debts.form.debtTotalLabel')}
            value={formatCurrencyAmount(summary.debtTotal, currency, locale)}
          />
          <SummaryRow
            label={t('debts.form.scheduleTotalLabel')}
            value={formatCurrencyAmount(summary.scheduleTotal, currency, locale)}
          />
          <SummaryRow
            label={
              summary.difference.kind === 'remaining'
                ? t('debts.form.remainingAmountLabel')
                : t('debts.form.excessAmountLabel')
            }
            value={formatCurrencyAmount(summary.difference.amount, currency, locale)}
          />
        </dl>
      )}
      {planErrors.map((message) => (
        <p
          className="m-0 text-[0.72rem] font-bold leading-[1.35] text-status-overdue-foreground"
          key={message}
          role="alert"
        >
          {formatError(message)}
        </p>
      ))}
    </section>
  );
}

function parseSummaryAmount(value: string): string | undefined {
  const amount = value.trim() || '0';
  return /^\d+(?:\.\d{0,2})?$/.test(amount) ? amount : undefined;
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="m-0 font-bold text-foreground">
        <bdi dir="ltr">{value}</bdi>
      </dd>
    </div>
  );
}

function getManualDateBounds(
  scheduleItems: readonly { dueDate: string }[],
  index: number,
): InstallmentDueDateRange {
  return getInstallmentDueDateRange({
    nextDueDate: scheduleItems[index + 1]?.dueDate,
    previousDueDate: scheduleItems[index - 1]?.dueDate,
  });
}
