import { useTranslation } from 'react-i18next';

import type { Currency } from '@collectify/contracts';

import {
  formatCurrencyAmount,
  useLocalization,
} from '@/shared/localization';
import type { buildAutomaticSchedulePreview } from '../../model/debt-draft';

export function InstallmentSchedulePreview({
  currency,
  disabled,
  onCustomize,
  schedulePreview,
  totalAmount,
}: {
  currency: Currency;
  disabled: boolean;
  onCustomize: () => void;
  schedulePreview: ReturnType<typeof buildAutomaticSchedulePreview>;
  totalAmount: string;
}) {
  const { t } = useTranslation();
  const { locale } = useLocalization();

  const formatPreviewDate = (value: string) =>
    new Intl.DateTimeFormat(locale, {
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
      year: 'numeric',
    }).format(new Date(`${value}T00:00:00.000Z`));

  if (schedulePreview === undefined) {
    return null;
  }

  return (
    <div className="grid gap-2">
      <p className="m-0 text-[0.68rem] leading-[1.4] text-muted-foreground">
        {t('debts.form.installmentAmountDistributionHelper')}
      </p>

      <section
        aria-live="polite"
        aria-labelledby="installment-preview-heading"
        className="overflow-hidden rounded-[5px] border border-border bg-card"
      >
        <div className="flex items-center justify-between gap-3 border-b border-border bg-background px-3 py-2">
          <h3
            className="m-0 text-[0.68rem] font-bold text-foreground"
            id="installment-preview-heading"
          >
            {t('debts.form.installmentPreviewLabel')}
          </h3>
          <span className="text-end text-[0.68rem] text-muted-foreground">
            {t('debts.form.installmentPreviewPaymentCount', {
              count: schedulePreview.scheduleItems.length,
            })}{' '}·{' '}
            <bdi dir="ltr" className="font-bold text-foreground">
              {formatCurrencyAmount(totalAmount, currency, locale, 'code')}
            </bdi>{' '}{t('debts.form.installmentPreviewTotalSuffix')}
          </span>
        </div>
        <div className="max-h-[205px] overflow-auto">
          <table className="w-full border-collapse text-start text-[0.68rem]">
            <caption className="sr-only">{t('debts.form.installmentPreviewCaption')}</caption>
            <colgroup>
              <col />
              <col className="w-[112px] max-sm:w-[104px]" />
              <col className="w-[104px] max-sm:w-[96px]" />
            </colgroup>
            <thead className="sr-only">
              <tr>
                <th className="px-2 py-1 text-start font-bold" scope="col">
                  {t('debts.form.installmentNumberLabel')}
                </th>
                <th className="px-2 py-1 text-start font-bold" scope="col">
                  {t('debts.form.installmentDueDateLabel')}
                </th>
                <th className="px-2 py-1 text-end font-bold" scope="col">
                  {t('debts.form.installmentAmountLabel')}
                </th>
              </tr>
            </thead>
            <tbody>
              {schedulePreview.scheduleItems.map((scheduleItem, index) => (
                <tr className="border-b border-border last:border-0" key={scheduleItem.dueDate}>
                  <th className="px-3 py-2 text-start font-normal text-muted-foreground" scope="row">
                    {t('debts.form.installmentPreviewNumber', {
                      number: index + 1,
                      count: schedulePreview.scheduleItems.length,
                    })}
                  </th>
                  <td className="px-3 py-2">
                    <time className="whitespace-nowrap" dateTime={scheduleItem.dueDate}>
                      {formatPreviewDate(scheduleItem.dueDate)}
                    </time>
                  </td>
                  <td className="px-3 py-2 text-end font-medium">
                    <bdi dir="ltr">
                      {formatCurrencyAmount(scheduleItem.amount, currency, locale, 'code')}
                    </bdi>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <button
        className="justify-self-start cursor-pointer rounded-sm border-0 bg-transparent px-1.5 py-1 text-[0.7rem] font-semibold text-primary transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-70"
        disabled={disabled}
        onClick={onCustomize}
        type="button"
      >
        {t('debts.form.customizeInstallments')}
      </button>
    </div>
  );
}
