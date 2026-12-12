import { useEffect } from 'react';
import { useFieldArray, useFormContext, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import {
  allocateInstallmentAmounts,
  getInstallmentDueDateRange,
  summarizeDebtPlanAmounts,
  type InstallmentDueDateRange,
} from '@collectify/domain/debt-plan';
import { parseMoney } from '@collectify/domain/money';

import { formatCurrencyAmount, useLocalization } from '@/shared/localization';
import { FormInput, FormSelect } from '@/shared/ui/form';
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

  const resetSchedule = () => {
    if (schedulePreview === undefined) {
      return;
    }

    replace(schedulePreview.scheduleItems.map(({ amount, dueDate }) => ({ amount, dueDate })));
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
          <div className="grid grid-cols-[0.85fr_0.85fr_1.2fr] items-start gap-2.5 max-[520px]:grid-cols-2">
            <FormInput<DebtDraft>
              disabled={isSubmitting}
              frameClassName="bg-card"
              formatError={formatError}
              inputMode="numeric"
              label={t('debts.form.installmentCountLabel')}
              name="installmentPlan.automatic.installmentCount"
              type="text"
            />
            <FormSelect<DebtDraft>
              disabled={isSubmitting}
              frameClassName="bg-card"
              formatError={formatError}
              label={t('debts.form.frequencyLabel')}
              name="installmentPlan.automatic.frequency"
              options={[
                { label: t('debts.form.monthlyOption'), value: 'monthly' },
                { label: t('debts.form.weeklyOption'), value: 'weekly' },
              ]}
            />
            <div className="max-[520px]:col-span-2">
              <FormInput<DebtDraft>
                disabled={isSubmitting}
                frameClassName="bg-card"
                formatError={formatError}
                label={t('debts.form.firstInstallmentDueDateLabel')}
                name="installmentPlan.automatic.firstInstallmentDueDate"
                type="date"
              />
            </div>
          </div>
          <InstallmentSchedulePreview
            currency={currency}
            disabled={isSubmitting}
            onCustomize={customize}
            schedulePreview={schedulePreview}
              totalAmount={totalAmount}
          />
        </>
      ) : (
        <section className="grid gap-3">
          <div className="flex items-center justify-between gap-3">
            <h3 className="m-0 text-[0.82rem] font-extrabold text-foreground">
              {t('debts.form.installmentScheduleLabel')}
            </h3>
            <div className="flex items-center gap-2">
              <button
                aria-describedby="manual-installment-count-guidance"
                className="min-h-9 shrink-0 cursor-pointer rounded-[4px] border border-border bg-card px-3 text-[0.72rem] font-bold text-primary transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-60"
                disabled={isAddDisabled}
                onClick={() => append({ amount: '', dueDate: '' })}
                type="button"
              >
                <span aria-hidden="true">+</span> {t('debts.form.addInstallment')}
              </button>
            </div>
          </div>
          <div className="flex items-center justify-between gap-3 text-[0.68rem]">
            {allowScheduleGeneration ? (
              <>
                <button
                  className="cursor-pointer border-0 bg-transparent p-0 text-primary underline underline-offset-2 focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-70"
                  disabled={isSubmitting}
                  onClick={reset}
                  type="button"
                >
                  {t('debts.form.backToAutomaticSchedule')}
                </button>
                <button
                  className="cursor-pointer border-0 bg-transparent p-0 font-medium text-card-foreground/80 transition-colors hover:text-foreground focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60"
                  disabled={isSubmitting || schedulePreview === undefined}
                  onClick={resetSchedule}
                  type="button"
                >
                  {t('debts.form.resetSchedule')}
                </button>
              </>
            ) : null}
          </div>
          <p
            className="sr-only"
            id="manual-installment-count-guidance"
          >
            {manualCountGuidance}
          </p>
          <div className="overflow-x-auto">
            <div className="min-w-[510px]">
              <div className={allowScheduleGeneration
                ? 'grid grid-cols-[88px_minmax(120px,1fr)_minmax(120px,1fr)_30px] gap-2 px-2 pb-1.5 text-[0.62rem] font-bold text-muted-foreground'
                : 'grid grid-cols-[88px_minmax(120px,1fr)_minmax(120px,1fr)_86px_30px] gap-2 px-2 pb-1.5 text-[0.62rem] font-bold text-muted-foreground'}>
                <span>{t('debts.form.installmentNumberLabel')}</span>
                <span>{t('debts.form.installmentDueDateLabel')}</span>
                <span className="text-end">{t('debts.form.installmentAmountLabel')}</span>
                {!allowScheduleGeneration ? <span>{t('debts.form.installmentStateLabel')}</span> : null}
                <span />
              </div>
              <ManualInstallmentSummary
                currency={currency}
                formatError={formatError}
                planErrors={manualPlanErrors}
                scheduleItems={manualScheduleItems}
                totalAmount={totalAmount}
              />
              <div className="grid gap-1.5">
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
                    amount: formatCurrencyAmount(paidAmount, currency, locale, 'code'),
                  }),
              );

              const status = installmentPayment?.paymentState === 'paid'
                ? t('debts.form.installmentStatePaid')
                : installmentPayment?.paymentState === 'partiallyPaid'
                  ? t('debts.form.installmentStatePartiallyPaid')
                  : t('debts.form.installmentStateUpcoming');

              return (
                <div className={allowScheduleGeneration
                  ? 'grid grid-cols-[88px_minmax(120px,1fr)_minmax(120px,1fr)_30px] items-center gap-2 rounded-[4px] border border-border bg-card px-2 py-1'
                  : 'grid grid-cols-[88px_minmax(120px,1fr)_minmax(120px,1fr)_86px_30px] items-center gap-2 rounded-[4px] border border-border bg-card px-2 py-1'} key={field.id}>
                  <span className="text-[0.68rem] font-bold text-foreground">
                    {t('debts.form.installmentNumberLabel')} {index + 1}
                  </span>
                  <FormInput<DebtDraft>
                    disabled={isSubmitting}
                    formatError={formatError}
                    className="min-h-[28px]"
                    frameClassName="!min-h-[34px] bg-card"
                    label={t('debts.form.installmentDueDateFieldLabel', { number: index + 1 })}
                    labelClassName="sr-only"
                    max={dateBounds.latestDueDate}
                    min={dateBounds.earliestDueDate}
                    name={`installmentPlan.manual.scheduleItems.${index}.dueDate`}
                    type="date"
                  />
                  <FormInput<DebtDraft>
                    className={
                      fullyPaidAmount
                        ? 'min-h-[28px] text-end read-only:cursor-not-allowed read-only:text-muted-foreground'
                        : 'min-h-[28px] text-end'
                    }
                    frameClassName="!min-h-[34px] bg-card"
                    disabled={isSubmitting}
                    formatError={formatError}
                    inputMode="decimal"
                    label={amountLabel}
                    labelClassName="sr-only"
                    icon={<bdi dir="ltr" className="text-[0.62rem] font-semibold">{currency}</bdi>}
                    name={`installmentPlan.manual.scheduleItems.${index}.amount`}
                    readOnly={fullyPaidAmount}
                    type="text"
                  />
                  {!allowScheduleGeneration ? <span className="text-[0.65rem] text-muted-foreground">{status}</span> : null}
                  <button
                    aria-describedby={
                      installmentHasPayments
                        ? 'manual-installment-count-guidance debt-payment-restriction-notice'
                        : 'manual-installment-count-guidance'
                    }
                    aria-label={t('debts.form.removeInstallment', { number: index + 1 })}
                    className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[4px] border-0 bg-transparent text-[1.1rem] text-muted-foreground transition hover:text-status-overdue-foreground disabled:cursor-not-allowed disabled:opacity-40"
                    disabled={
                      isSubmitting || fields.length <= 2 || installmentHasPayments
                    }
                    onClick={() => remove(index)}
                    type="button"
                  >
                    <span aria-hidden="true">×</span>
                  </button>
                </div>
              );
            })}
              </div>
              {installmentPaymentsById.size > 0 ? (
                <p className="m-0 mt-2 text-[0.65rem] leading-[1.35] text-muted-foreground">
                  {t('debts.drawer.paidInstallmentAmountsNote')} {t('debts.drawer.installmentsWithPaymentsCannotBeRemoved')}
                </p>
              ) : null}
              {!allowScheduleGeneration ? (
                <button
                  className="mt-2 border-0 bg-transparent p-0 text-[0.65rem] font-semibold text-muted-foreground underline underline-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                  disabled={isSplitDisabled}
                  onClick={splitAmountsEqually}
                  type="button"
                >
                  {t('debts.form.splitAmountsEqually')}
                </button>
              ) : null}
            </div>
          </div>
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
      className="sticky top-0 z-10 border-y border-border bg-card px-2.5 py-2"
    >
      {summary === undefined ? (
        <p className="m-0 text-[0.7rem] leading-[1.4] text-muted-foreground">
          {t('debts.form.installmentSummaryUnavailable')}
        </p>
      ) : (
        <div className="flex items-center justify-between gap-3 text-[0.68rem]">
          <span className="font-bold text-foreground">
            {t('debts.form.scheduleTotalLabel')} <bdi dir="ltr">{formatCurrencyAmount(summary.scheduleTotal, currency, locale, 'code')}</bdi>
          </span>
          <span className={parseMoney(summary.difference.amount) === 0n ? 'font-bold text-primary' : 'font-bold text-status-overdue-foreground'}>
            {parseMoney(summary.difference.amount) === 0n
              ? t('debts.form.amountsMatch')
              : <>{t('debts.form.differenceLabel')} <bdi dir="ltr">{formatCurrencyAmount(summary.difference.amount, currency, locale, 'code')}</bdi></>}
          </span>
        </div>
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

function getManualDateBounds(
  scheduleItems: readonly { dueDate: string }[],
  index: number,
): InstallmentDueDateRange {
  return getInstallmentDueDateRange({
    nextDueDate: scheduleItems[index + 1]?.dueDate,
    previousDueDate: scheduleItems[index - 1]?.dueDate,
  });
}
