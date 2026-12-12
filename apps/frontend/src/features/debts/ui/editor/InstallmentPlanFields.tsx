import { useEffect } from 'react';
import { useFieldArray, useFormContext, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';

import {
  allocateInstallmentAmounts,
  getInstallmentDueDateRange,
  isValidDateOnly,
  summarizeDebtPlanAmounts,
  type InstallmentDueDateRange,
} from '@collectify/domain/debt-plan';
import { parseMoney } from '@collectify/domain/money';
import type { DebtResponse } from '@collectify/contracts';

import { formatCurrencyAmount, useLocalization } from '@/shared/localization';
import { FormInput, FormSelect } from '@/shared/ui/form';
import {
  buildAutomaticSchedulePreview,
  getManualScheduleMaximum,
  type DebtDraft,
  type PaidScheduleItemConstraint,
} from '../../model/debt-draft';
import { InstallmentSchedulePreview } from './InstallmentSchedulePreview';

const businessDateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit',
});

function getIstanbulBusinessDate(at = new Date()): string {
  const parts = businessDateFormatter.formatToParts(at);
  return `${parts.find((part) => part.type === 'year')?.value}-${parts.find((part) => part.type === 'month')?.value}-${parts.find((part) => part.type === 'day')?.value}`;
}

export function InstallmentPlanFields({
  allowScheduleGeneration,
  addInstallmentDisabled,
  formatError,
  isSubmitting,
  installmentPaymentsById,
  savedScheduleItems,
}: {
  allowScheduleGeneration: boolean;
  addInstallmentDisabled: boolean;
  formatError: (error: string) => string;
  isSubmitting: boolean;
  installmentPaymentsById: ReadonlyMap<string, PaidScheduleItemConstraint>;
  savedScheduleItems: DebtResponse['scheduleItems'];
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
              showChevron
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
                  className="cursor-pointer rounded-sm border-0 bg-transparent px-1.5 py-1 text-[0.7rem] font-semibold text-primary transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-70"
                  disabled={isSubmitting}
                  onClick={reset}
                  type="button"
                >
                  {t('debts.form.backToAutomaticSchedule')}
                </button>
                <button
                  className="cursor-pointer rounded-sm border-0 bg-transparent px-1.5 py-1 text-[0.7rem] font-semibold text-card-foreground/80 transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60"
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
          <ManualInstallmentSummary
            currency={currency}
            formatError={formatError}
            planErrors={manualPlanErrors}
            scheduleItems={manualScheduleItems}
            totalAmount={totalAmount}
          />
          <div className="min-w-0">
            <div className="debt-installment-grid">
              <div className={allowScheduleGeneration
                ? 'debt-installment-columns grid grid-cols-[76px_minmax(145px,1.1fr)_minmax(120px,1fr)_28px] gap-2 px-2 pb-1.5 text-[0.68rem] font-bold text-muted-foreground'
                : 'debt-installment-columns debt-installment-columns-edit grid grid-cols-[76px_minmax(145px,1.1fr)_minmax(120px,1fr)_80px_28px] gap-2 px-2 pb-1.5 text-[0.68rem] font-bold text-muted-foreground'}>
                <span>{t('debts.form.installmentNumberLabel')}</span>
                <span>{t('debts.form.installmentDueDateLabel')}</span>
                <span className="text-end">{t('debts.form.installmentAmountHeading', { currency })}</span>
                {!allowScheduleGeneration ? <span className="debt-installment-state-heading">{t('debts.form.installmentStateLabel')}</span> : null}
                <span className="debt-installment-remove-heading" />
              </div>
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

              const dueDate = manualScheduleItems?.[index]?.dueDate ?? '';
              const savedItem = field.savedScheduleItemId
                ? savedScheduleItems.find((item) => item.id === field.savedScheduleItemId)
                : undefined;
              const timing = dueDate === savedItem?.dueDate ? savedItem.timing : getTiming(dueDate);
              const timingLabel = timing === 'overdue'
                ? t('debts.form.installmentTimingOverdue')
                : timing === 'dueToday'
                  ? t('debts.form.installmentTimingDueToday')
                  : timing === 'upcoming'
                    ? t('debts.form.installmentTimingUpcoming')
                    : undefined;
              const isPartiallyPaid = installmentPayment?.paymentState === 'partiallyPaid';
              const status = installmentPayment?.paymentState === 'paid'
                ? t('debts.form.installmentStatePaid')
                : isPartiallyPaid
                  ? t('debts.form.installmentStatePartiallyPaid')
                  : timingLabel ?? '—';

              return (
                <div className={allowScheduleGeneration
                  ? 'debt-installment-columns grid grid-cols-[76px_minmax(145px,1.1fr)_minmax(120px,1fr)_28px] items-center gap-2 border-b border-border px-2 py-2 first:border-t'
                  : 'debt-installment-columns debt-installment-columns-edit grid grid-cols-[76px_minmax(145px,1.1fr)_minmax(120px,1fr)_80px_28px] items-center gap-2 border-b border-border px-2 py-2 first:border-t'} key={field.id}>
                  <span className="debt-installment-number min-w-0 text-[0.68rem] font-bold text-foreground">
                    {t('debts.form.installmentNumberLabel')} {index + 1}
                  </span>
                  <FormInput<DebtDraft>
                    disabled={isSubmitting}
                    formatError={formatError}
                    className="min-h-[34px] min-w-0 text-[0.85rem] tabular-nums"
                    frameClassName="!min-h-[38px] min-w-0 bg-card"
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
                        ? 'min-h-[34px] min-w-0 text-end text-[0.85rem] font-medium tabular-nums read-only:cursor-not-allowed read-only:text-muted-foreground'
                        : 'min-h-[34px] min-w-0 text-end text-[0.85rem] font-medium tabular-nums'
                    }
                    frameClassName={fullyPaidAmount ? '!min-h-[38px] min-w-0 bg-muted opacity-75' : '!min-h-[38px] min-w-0 bg-card'}
                    disabled={isSubmitting}
                    formatError={formatError}
                    inputMode="decimal"
                    label={amountLabel}
                    labelClassName="sr-only"
                    name={`installmentPlan.manual.scheduleItems.${index}.amount`}
                    readOnly={fullyPaidAmount}
                    type="text"
                  />
                  {!allowScheduleGeneration ? (
                    <span className="debt-installment-state grid min-w-0 justify-items-start gap-0.5 text-[0.68rem] font-medium leading-tight">
                      <span className={timing === 'overdue' && installmentPayment?.paymentState !== 'paid' && !isPartiallyPaid ? 'text-status-overdue-foreground' : 'text-muted-foreground'}>
                        {status}
                      </span>
                      {isPartiallyPaid && timingLabel ? (
                        <span className={timing === 'overdue' ? 'text-status-overdue-foreground' : 'text-muted-foreground'}>
                          {timingLabel}
                        </span>
                      ) : null}
                    </span>
                  ) : null}
                  <button
                    aria-describedby={
                      installmentHasPayments
                        ? 'manual-installment-count-guidance debt-payment-restriction-notice'
                        : 'manual-installment-count-guidance'
                    }
                    aria-label={t('debts.form.removeInstallment', { number: index + 1 })}
                    className="debt-installment-remove inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[4px] border-0 bg-transparent text-muted-foreground transition hover:bg-status-overdue/10 hover:text-status-overdue-foreground focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-40"
                    disabled={
                      isSubmitting || fields.length <= 2 || installmentHasPayments
                    }
                    onClick={() => remove(index)}
                    type="button"
                  >
                  <X aria-hidden="true" size={15} />
                  </button>
                </div>
              );
            })}
              </div>
              {installmentPaymentsById.size > 0 ? (
                <p className="m-0 mt-3 text-[0.68rem] leading-[1.55] text-muted-foreground">
                  {t('debts.drawer.paidInstallmentAmountsNote')} {t('debts.drawer.installmentsWithPaymentsCannotBeRemoved')}
                </p>
              ) : null}
              {!allowScheduleGeneration ? (
                <button
                  className="mt-2 cursor-pointer rounded-sm border-0 bg-transparent px-1.5 py-1 text-[0.7rem] font-semibold text-primary transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60"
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
          <span className={parseMoney(summary.difference.amount) === 0n ? 'font-medium text-primary' : 'font-bold text-status-overdue-foreground'}>
            {parseMoney(summary.difference.amount) === 0n
              ? t('debts.form.amountsMatch')
              : <bdi dir="auto">{t(summary.difference.kind === 'remaining' ? 'debts.form.remainingAmountLabel' : 'debts.form.excessAmountLabel', { amount: formatCurrencyAmount(summary.difference.amount, currency, locale, 'code') })}</bdi>}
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

function getTiming(value: string): 'upcoming' | 'dueToday' | 'overdue' | undefined {
  if (!isValidDateOnly(value)) return undefined;
  const businessDate = getIstanbulBusinessDate();
  return value > businessDate ? 'upcoming' : value < businessDate ? 'overdue' : 'dueToday';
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
