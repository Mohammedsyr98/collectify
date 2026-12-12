import { useTranslation } from 'react-i18next';

import type { Currency } from '@collectify/contracts';

import {
  formatCurrencyAmount,
  formatDateOnly,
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

  if (schedulePreview === undefined) {
    return null;
  }

  return (
    <div className="grid gap-2">
      <p className="m-0 text-[0.72rem] leading-[1.35] text-muted-foreground">
        {t('debts.form.installmentCountGuidance', {
          maximum: schedulePreview.maximumInstallmentCount,
          minimum: 2,
        })}
      </p>

      <section
        aria-live="polite"
        aria-labelledby="installment-preview-heading"
        className="grid gap-2 overflow-hidden rounded-[5px] border border-border bg-background p-3"
      >
        <div className="flex items-center justify-between gap-3 border-b border-border pb-2">
          <h3
            className="m-0 text-[0.78rem] font-black text-foreground"
            id="installment-preview-heading"
          >
            {t('debts.form.installmentPreviewLabel')}
          </h3>
          <span className="text-end text-[0.68rem] text-muted-foreground">
            {schedulePreview.scheduleItems.length} {t('debts.form.installmentsOption').toLowerCase()} ·{' '}
            <bdi dir="ltr" className="font-bold text-foreground">
              {formatCurrencyAmount(totalAmount, currency, locale, 'code')}
            </bdi>
          </span>
        </div>
        <div className="max-h-[205px] overflow-auto">
          <table className="w-full border-collapse text-start text-[0.75rem]">
            <caption className="sr-only">{t('debts.form.installmentPreviewCaption')}</caption>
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
                <tr className="border-t border-border" key={scheduleItem.dueDate}>
                  <th className="px-2 py-2 text-start font-bold" scope="row">
                    {index + 1}
                  </th>
                  <td className="px-2 py-2">
                    <time dateTime={scheduleItem.dueDate}>
                      {formatDateOnly(scheduleItem.dueDate, locale)}
                    </time>
                  </td>
                  <td className="px-2 py-2 text-end font-bold">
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
        className="justify-self-start border-0 bg-transparent p-0 text-[0.7rem] font-bold text-primary underline underline-offset-4 disabled:cursor-wait disabled:opacity-70"
        disabled={disabled}
        onClick={onCustomize}
        type="button"
      >
        {t('debts.form.customizeInstallments')}
      </button>
    </div>
  );
}
